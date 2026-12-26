import type { LocalPost } from '../types';

/**
 * Normalizes text for comparison across languages (Arabic, French, English):
 * - Lowercases
 * - Removes Arabic diacritics (Tashkeel) and unifies Alef/Yaa/Taa Marbuta
 * - Strips accents / diacritics in Latin characters
 * - Strips punctuation and excessive whitespace
 */
export function normalizeTextForMatching(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    // Remove Arabic Tashkeel (diacritics)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Normalize Arabic letters (أ إ آ -> ا, ة -> ه, ى -> ي)
    .replace(/[أإآء]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    // Remove Latin diacritics / accents (é, è, ê -> e)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Remove punctuation, emojis, and symbols, keeping alphanumeric characters
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    // Collapse multiple spaces into one
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes word-level Jaccard similarity between two normalized strings.
 */
function computeWordJaccard(a: string, b: string): number {
  const wordsA = new Set(a.split(' ').filter((w) => w.length >= 2));
  const wordsB = new Set(b.split(' ').filter((w) => w.length >= 2));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;

  let intersection = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) {
      intersection++;
    }
  }
  const union = new Set([...wordsA, ...wordsB]).size;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Determines whether two posts represent the same news item / report.
 */
export function arePostsDuplicates(p1: LocalPost, p2: LocalPost): boolean {
  if (p1.id === p2.id) return true;

  // Must share the same city or country scope
  const sameCity =
    p1.city.trim().toLowerCase() === p2.city.trim().toLowerCase() ||
    p1.city === '__ALL_CITIES__' ||
    p2.city === '__ALL_CITIES__';

  if (!sameCity) return false;

  const normTitle1 = normalizeTextForMatching(p1.title);
  const normTitle2 = normalizeTextForMatching(p2.title);

  // Exact normalized title match (min 4 characters)
  if (normTitle1.length >= 4 && normTitle1 === normTitle2) {
    return true;
  }

  // Exact image match in same category
  if (
    p1.imageUrl &&
    p2.imageUrl &&
    p1.imageUrl.trim() === p2.imageUrl.trim() &&
    p1.category === p2.category
  ) {
    return true;
  }

  // High token similarity between titles (> 0.70)
  if (normTitle1.length >= 6 && normTitle2.length >= 6) {
    const titleSim = computeWordJaccard(normTitle1, normTitle2);
    if (titleSim >= 0.7) {
      return true;
    }
  }

  // High token similarity across title + description
  const fullText1 = normalizeTextForMatching(`${p1.title} ${p1.description.slice(0, 160)}`);
  const fullText2 = normalizeTextForMatching(`${p2.title} ${p2.description.slice(0, 160)}`);
  if (fullText1.length >= 10 && fullText2.length >= 10) {
    const combinedSim = computeWordJaccard(fullText1, fullText2);
    if (combinedSim >= 0.75) {
      return true;
    }
  }

  return false;
}

/**
 * Deduplicates and groups repeated posts.
 * Returns an array where duplicates are consolidated under the newest post,
 * with `repeatCount` and `duplicatePosts` set accordingly.
 */
export function deduplicateAndGroupPosts(posts: LocalPost[]): LocalPost[] {
  if (!posts || posts.length <= 1) {
    return posts.map((p) => ({ ...p, repeatCount: 1, duplicatePosts: [] }));
  }

  const groups: LocalPost[][] = [];
  const assigned = new Set<string>();

  for (let i = 0; i < posts.length; i++) {
    const current = posts[i];
    if (assigned.has(current.id)) continue;

    const group: LocalPost[] = [current];
    assigned.add(current.id);

    for (let j = i + 1; j < posts.length; j++) {
      const candidate = posts[j];
      if (assigned.has(candidate.id)) continue;

      if (arePostsDuplicates(current, candidate)) {
        group.push(candidate);
        assigned.add(candidate.id);
      }
    }

    groups.push(group);
  }

  // Map each group into a single consolidated post
  return groups.map((group) => {
    // Primary post is the first one (most recent, assuming posts is ordered desc by date)
    const primary = group[0];
    const duplicates = group.slice(1);
    const repeatCount = group.length;

    return {
      ...primary,
      repeatCount,
      duplicatePosts: duplicates,
    };
  });
}
