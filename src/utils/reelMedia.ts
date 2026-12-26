export interface ParsedReelMedia {
  kind: 'video';
  url: string;
  providerLabel: string;
}

export const BLOCKED_VIDEO_HOSTS = [
  'youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'tiktok.com',
  'instagram.com',
  'facebook.com',
  'fb.watch',
  'fb.com',
  'vimeo.com',
  'dailymotion.com',
  'dai.ly',
  'twitter.com',
  'x.com',
  't.co',
  'snapchat.com',
  'twitch.tv',
] as const;

const LOCAL_MEDIA_REGEX = /^\/api\/media\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v|ogg)$/i;

export function isAppHostedVideoPath(rawUrl: string): boolean {
  return LOCAL_MEDIA_REGEX.test(rawUrl.trim());
}

export function isBlockedSocialVideoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || isAppHostedVideoPath(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    return BLOCKED_VIDEO_HOSTS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    const lower = trimmed.toLowerCase();
    return BLOCKED_VIDEO_HOSTS.some((blocked) => lower.includes(blocked));
  }
}

export function isValidReelHttpsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.length > 500) return false;
  if (isAppHostedVideoPath(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isDirectLocalVideoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (isAppHostedVideoPath(trimmed)) return true;
  if (!isValidReelHttpsUrl(trimmed)) return false;
  if (isBlockedSocialVideoUrl(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return /\.(mp4|webm|mov|m4v|ogg)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function isAllowedRealVideoUrl(rawUrl: string): boolean {
  return isDirectLocalVideoUrl(rawUrl);
}

export function parseReelMedia(rawUrl?: string): ParsedReelMedia | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || !isAllowedRealVideoUrl(trimmed)) return null;

  if (isAppHostedVideoPath(trimmed)) {
    const extMatch = trimmed.match(/\.(mp4|webm|mov|m4v|ogg)$/i);
    return {
      kind: 'video',
      url: trimmed,
      providerLabel: extMatch?.[1]?.toUpperCase() || 'LOCAL VIDEO',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const extMatch = parsed.pathname.match(/\.(mp4|webm|mov|m4v|ogg)$/i);
  const label = extMatch?.[1]?.toUpperCase() || 'VIDEO';

  return {
    kind: 'video',
    url: trimmed,
    providerLabel: label,
  };
}
