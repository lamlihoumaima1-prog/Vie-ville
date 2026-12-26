import {
  WORLD_LOCATIONS,
  getCitiesForRegion,
  getNeighborhoodsForCity,
  getRegionsForCountry,
} from './locations';
import type { Language } from '../types';

export interface GeoCountryOption {
  /** Stored/display value saved in Firestore (keeps curated French names like 'France', 'Maroc') */
  name: string;
  /** ISO 3166-1 alpha-2 code (e.g., 'FR', 'MA') */
  iso2: string;
  /** English name expected by countriesnow.space API */
  apiName: string;
}

export interface GeoRegionOption {
  /** Display/stored name (e.g. '78 - Yvelines' or 'Casablanca-Settat') */
  name: string;
  /** Optional official code (e.g. French département code '78') */
  code?: string;
}

export interface GeoCityOption {
  name: string;
  code?: string;
  postcode?: string;
}

export interface GeoPostalMatch {
  city: string;
  region: string;
  regionCode?: string;
  postcode: string;
}

const CURATED_COUNTRY_META: Record<string, { iso2: string; apiName: string }> = {
  France: { iso2: 'FR', apiName: 'France' },
  Maroc: { iso2: 'MA', apiName: 'Morocco' },
  Belgique: { iso2: 'BE', apiName: 'Belgium' },
  Canada: { iso2: 'CA', apiName: 'Canada' },
  Suisse: { iso2: 'CH', apiName: 'Switzerland' },
  Algérie: { iso2: 'DZ', apiName: 'Algeria' },
  Tunisie: { iso2: 'TN', apiName: 'Tunisia' },
  Sénégal: { iso2: 'SN', apiName: 'Senegal' },
  Espagne: { iso2: 'ES', apiName: 'Spain' },
  Italie: { iso2: 'IT', apiName: 'Italy' },
  'Royaume-Uni': { iso2: 'GB', apiName: 'United Kingdom' },
  'États-Unis': { iso2: 'US', apiName: 'United States' },
};

const CURATED_REGION_CODES: Record<string, Record<string, string>> = {
  Maroc: {
    'Tanger-Tétouan-Al Hoceïma': '01',
    'Rabat-Salé-Kénitra': '04',
    'Casablanca-Settat': '06',
    'Marrakech-Safi': '07',
  },
  Algérie: {
    Alger: '16',
    Oran: '31',
  },
  Tunisie: {
    Tunis: '11',
  },
};

export function formatRegionOptionLabel(region: GeoRegionOption): string {
  const code = region.code?.trim();
  if (!code) return region.name;
  const escapedPrefix = `${code} - `;
  if (region.name.startsWith(escapedPrefix) || region.name.startsWith(`${code}-`)) {
    return region.name;
  }
  return `${code} - ${region.name}`;
}

function compareRegions(a: GeoRegionOption, b: GeoRegionOption): number {
  const aCode = a.code?.trim() ?? '';
  const bCode = b.code?.trim() ?? '';
  const aNum = /^[0-9]+[A-B]?$/i.test(aCode);
  const bNum = /^[0-9]+[A-B]?$/i.test(bCode);
  if (aNum && bNum) {
    return aCode.localeCompare(bCode, 'fr', { numeric: true });
  }
  if (aNum) return -1;
  if (bNum) return 1;
  if (aCode && bCode) {
    return aCode.localeCompare(bCode, 'fr', { numeric: true });
  }
  return a.name.localeCompare(b.name, 'fr');
}

// In-memory caches to keep switching fast and avoid redundant network calls
let cachedCountries: GeoCountryOption[] | null = null;
const regionsCache = new Map<string, GeoRegionOption[]>();
const citiesCache = new Map<string, GeoCityOption[]>();
const neighborhoodsCache = new Map<string, string[]>();
const bboxCache = new Map<string, [number, number, number, number] | null>();
const postalCache = new Map<string, GeoPostalMatch[]>();

function getLocalizedCountryLabel(iso2: string, fallback: string, lang: Language): string {
  if (!iso2) return fallback;
  try {
    const formatter = new Intl.DisplayNames([lang], { type: 'region' });
    return formatter.of(iso2.toUpperCase()) || fallback;
  } catch {
    return fallback;
  }
}

export function getInitialCountries(): GeoCountryOption[] {
  return WORLD_LOCATIONS.map((c) => {
    const meta = CURATED_COUNTRY_META[c.name] ?? { iso2: '', apiName: c.name };
    return {
      name: c.name,
      iso2: meta.iso2,
      apiName: meta.apiName,
    };
  });
}

export function formatCountryOptionLabel(option: GeoCountryOption, lang: Language): string {
  if (lang === 'fr' && CURATED_COUNTRY_META[option.name]) {
    return option.name;
  }
  return getLocalizedCountryLabel(option.iso2, option.name, lang);
}

function resolveCountryMeta(countryName: string): { iso2: string; apiName: string } {
  const curated = CURATED_COUNTRY_META[countryName];
  if (curated) return curated;
  const fromCache = cachedCountries?.find(
    (c) => c.name.toLowerCase() === countryName.trim().toLowerCase()
  );
  if (fromCache) return { iso2: fromCache.iso2, apiName: fromCache.apiName };
  return { iso2: '', apiName: countryName.trim() };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 5500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Loads all real countries worldwide (priority curated list first, then full ISO list).
 */
export async function fetchAllCountries(lang: Language): Promise<GeoCountryOption[]> {
  if (cachedCountries) return cachedCountries;

  const base = getInitialCountries();
  const seenIso = new Set(base.map((c) => c.iso2.toUpperCase()).filter(Boolean));
  const seenApi = new Set(base.map((c) => c.apiName.toLowerCase()));

  try {
    const json = await fetchJsonWithTimeout<{
      error: boolean;
      data?: Array<{ name: string; Iso2: string }>;
    }>('https://countriesnow.space/api/v0.1/countries/iso', 6000);

    if (!json.error && Array.isArray(json.data)) {
      const extras: GeoCountryOption[] = [];
      for (const item of json.data) {
        const apiName = String(item.name ?? '').trim();
        const iso2 = String(item.Iso2 ?? '').trim().toUpperCase();
        if (!apiName || !iso2) continue;
        if (seenIso.has(iso2) || seenApi.has(apiName.toLowerCase())) continue;
        seenIso.add(iso2);
        seenApi.add(apiName.toLowerCase());
        // Store localized French/canonical name so Firestore country names stay readable
        const displayName = getLocalizedCountryLabel(iso2, apiName, 'fr');
        extras.push({ name: displayName, iso2, apiName });
      }
      extras.sort((a, b) =>
        formatCountryOptionLabel(a, lang).localeCompare(formatCountryOptionLabel(b, lang))
      );
      cachedCountries = [...base, ...extras];
      return cachedCountries;
    }
  } catch {
    // Graceful fallback to curated list
  }

  return base;
}

/**
 * Loads all real regions/departments/provinces for a given country.
 * - France uses the official French government API (all 101 départements).
 * - Every other country uses countriesnow.space.
 */
export async function fetchRegionsForCountryLive(countryName: string): Promise<GeoRegionOption[]> {
  const key = countryName.trim().toLowerCase();
  const cached = regionsCache.get(key);
  if (cached) return cached;

  const meta = resolveCountryMeta(countryName);
  const curatedCodeMap = CURATED_REGION_CODES[countryName] ?? {};
  const curated = getRegionsForCountry(countryName).map((r) => ({
    name: r.name,
    code: r.name.match(/^([0-9A-B]{2,3})\s*-/)?.[1] ?? curatedCodeMap[r.name],
  }));

  if (meta.iso2 === 'FR' || key === 'france') {
    try {
      const data = await fetchJsonWithTimeout<Array<{ nom: string; code: string }>>(
        'https://geo.api.gouv.fr/departements?fields=nom,code'
      );
      if (Array.isArray(data) && data.length > 0) {
        const list: GeoRegionOption[] = data
          .map((d) => ({ name: `${d.code} - ${d.nom}`, code: d.code }))
          .sort(compareRegions);
        regionsCache.set(key, list);
        return list;
      }
    } catch {
      return curated.sort(compareRegions);
    }
  }

  try {
    const url = `https://countriesnow.space/api/v0.1/countries/states/q?country=${encodeURIComponent(meta.apiName)}`;
    const json = await fetchJsonWithTimeout<{
      error: boolean;
      data?: { states?: Array<{ name: string; state_code?: string }> };
    }>(url);

    if (!json.error && Array.isArray(json.data?.states) && json.data!.states!.length > 0) {
      const merged: GeoRegionOption[] = [];
      const seen = new Set<string>();
      for (const s of json.data!.states!) {
        const cleanName = String(s.name ?? '').trim();
        if (!cleanName || seen.has(cleanName.toLowerCase())) continue;
        seen.add(cleanName.toLowerCase());
        const code = String(s.state_code ?? '').trim() || curatedCodeMap[cleanName];
        merged.push({ name: cleanName, code });
      }
      // Keep curated names if not already present (preserves existing saved posts)
      for (const c of curated) {
        if (!seen.has(c.name.toLowerCase())) {
          seen.add(c.name.toLowerCase());
          merged.push(c);
        }
      }
      merged.sort(compareRegions);
      regionsCache.set(key, merged);
      return merged;
    }
  } catch {
    // Fallback to curated
  }

  return curated.length > 0 ? curated.sort(compareRegions) : [{ name: countryName }];
}

/**
 * Loads all real cities/communes for a selected region/department.
 * - France uses geo.api.gouv.fr (all 35,000+ real communes in the département).
 * - Other countries use countriesnow.space.
 */
export async function fetchCitiesForRegionLive(
  countryName: string,
  regionName: string,
  regionCode?: string
): Promise<GeoCityOption[]> {
  const key = `${countryName.trim().toLowerCase()}__${regionName.trim().toLowerCase()}`;
  const cached = citiesCache.get(key);
  if (cached) return cached;

  const meta = resolveCountryMeta(countryName);
  const curated = getCitiesForRegion(countryName, regionName).map((c) => ({ name: c.name }));

  if (meta.iso2 === 'FR' || countryName.trim().toLowerCase() === 'france') {
    const deptCode = regionCode || regionName.match(/^([0-9A-B]{2,3})\s*-/)?.[1];
    if (deptCode) {
      try {
        const data = await fetchJsonWithTimeout<
          Array<{ nom: string; code: string; codesPostaux?: string[]; population?: number }>
        >(
          `https://geo.api.gouv.fr/departements/${encodeURIComponent(deptCode)}/communes?fields=nom,code,codesPostaux,population`
        );
        if (Array.isArray(data) && data.length > 0) {
          const list: GeoCityOption[] = data
            .map((c) => ({
              name: c.nom,
              code: c.code,
              postcode: c.codesPostaux?.[0],
            }))
            .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
          citiesCache.set(key, list);
          return list;
        }
      } catch {
        return curated;
      }
    }
  }

  try {
    const url = `https://countriesnow.space/api/v0.1/countries/state/cities/q?country=${encodeURIComponent(meta.apiName)}&state=${encodeURIComponent(regionName)}`;
    const json = await fetchJsonWithTimeout<{
      error: boolean;
      data?: string[];
    }>(url);

    if (!json.error && Array.isArray(json.data) && json.data.length > 0) {
      const seen = new Set<string>();
      const list: GeoCityOption[] = [];
      for (const raw of json.data) {
        const name = String(raw ?? '').trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        list.push({ name });
      }
      for (const c of curated) {
        if (!seen.has(c.name.toLowerCase())) {
          seen.add(c.name.toLowerCase());
          list.push(c);
        }
      }
      list.sort((a, b) => a.name.localeCompare(b.name));
      citiesCache.set(key, list);
      return list;
    }
  } catch {
    // Fallback below
  }

  // Fallback for countries/states where state/cities returns empty: try fetching top cities for the country
  return curated;
}

/**
 * Loads all real cities across the entire country when "All regions" is selected.
 */
export async function fetchAllCitiesForCountryLive(
  countryName: string
): Promise<GeoCityOption[]> {
  const key = `${countryName.trim().toLowerCase()}__all_regions`;
  const cached = citiesCache.get(key);
  if (cached) return cached;

  const meta = resolveCountryMeta(countryName);
  const curated: GeoCityOption[] = [];
  const seen = new Set<string>();
  for (const reg of getRegionsForCountry(countryName)) {
    for (const city of reg.cities) {
      if (!seen.has(city.name.toLowerCase())) {
        seen.add(city.name.toLowerCase());
        curated.push({ name: city.name });
      }
    }
  }

  if (meta.iso2 === 'FR' || countryName.trim().toLowerCase() === 'france') {
    try {
      const data = await fetchJsonWithTimeout<
        Array<{ nom: string; code: string; codesPostaux?: string[]; population?: number }>
      >('https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,population&limit=1000', 6000);
      if (Array.isArray(data) && data.length > 0) {
        const list: GeoCityOption[] = [...curated];
        for (const c of data) {
          if (!c.nom || seen.has(c.nom.toLowerCase())) continue;
          seen.add(c.nom.toLowerCase());
          list.push({ name: c.nom, code: c.code, postcode: c.codesPostaux?.[0] });
        }
        list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        citiesCache.set(key, list);
        return list;
      }
    } catch {
      return curated;
    }
  }

  try {
    const url = `https://countriesnow.space/api/v0.1/countries/cities/q?country=${encodeURIComponent(meta.apiName)}`;
    const json = await fetchJsonWithTimeout<{ error: boolean; data?: string[] }>(url, 6000);
    if (!json.error && Array.isArray(json.data) && json.data.length > 0) {
      const list: GeoCityOption[] = [...curated];
      for (const raw of json.data) {
        const name = String(raw ?? '').trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        list.push({ name });
      }
      list.sort((a, b) => a.name.localeCompare(b.name));
      citiesCache.set(key, list);
      return list;
    }
  } catch {
    // Fallback below
  }

  return curated;
}

interface PhotonFeature {
  properties?: {
    name?: string;
    district?: string;
    locality?: string;
    city?: string;
    osm_value?: string;
    extent?: [number, number, number, number]; // [west, north, east, south]
    countrycode?: string;
  };
}

async function getCityBbox(
  countryName: string,
  cityName: string
): Promise<[number, number, number, number] | null> {
  const key = `${countryName.trim().toLowerCase()}__${cityName.trim().toLowerCase()}`;
  if (bboxCache.has(key)) return bboxCache.get(key) ?? null;

  const meta = resolveCountryMeta(countryName);
  try {
    const q = `${cityName}, ${meta.apiName}`;
    const json = await fetchJsonWithTimeout<{ features?: PhotonFeature[] }>(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=3`
    );
    const match = (json.features ?? []).find((f) => {
      const cc = f.properties?.countrycode?.toUpperCase();
      if (meta.iso2 && cc && cc !== meta.iso2) return false;
      return Array.isArray(f.properties?.extent) && f.properties!.extent!.length === 4;
    });
    const ext = match?.properties?.extent;
    if (ext) {
      // Photon extent is [west, north, east, south]; normalize to [west, south, east, north]
      const normalized: [number, number, number, number] = [
        Math.min(ext[0], ext[2]),
        Math.min(ext[1], ext[3]),
        Math.max(ext[0], ext[2]),
        Math.max(ext[1], ext[3]),
      ];
      bboxCache.set(key, normalized);
      return normalized;
    }
  } catch {
    // Ignore
  }
  bboxCache.set(key, null);
  return null;
}

/**
 * Fetches real neighborhoods / suburbs / quarters for ANY city worldwide
 * by merging curated neighborhoods with live OpenStreetMap (Photon) district lookups.
 */
export async function fetchNeighborhoodsForCityLive(
  countryName: string,
  regionName: string,
  cityName: string
): Promise<string[]> {
  if (!cityName.trim()) return [];
  const key = `${countryName.trim().toLowerCase()}__${regionName.trim().toLowerCase()}__${cityName.trim().toLowerCase()}`;
  const cached = neighborhoodsCache.get(key);
  if (cached) return cached;

  const curated = getNeighborhoodsForCity(countryName, regionName, cityName);
  const seen = new Set(curated.map((n) => n.toLowerCase()));
  const merged = [...curated];

  const meta = resolveCountryMeta(countryName);
  const bbox = await getCityBbox(countryName, cityName);

  const queries = bbox
    ? [
        `https://photon.komoot.io/api/?q=${encodeURIComponent(cityName)}&osm_tag=place:suburb&bbox=${bbox.join(',')}&limit=20`,
        `https://photon.komoot.io/api/?q=quartier&osm_tag=place:neighbourhood&bbox=${bbox.join(',')}&limit=15`,
        `https://photon.komoot.io/api/?q=hay&osm_tag=place:neighbourhood&bbox=${bbox.join(',')}&limit=15`,
        `https://photon.komoot.io/api/?q=centre&bbox=${bbox.join(',')}&limit=8`,
      ]
    : [
        `https://photon.komoot.io/api/?q=${encodeURIComponent(cityName + ' ' + meta.apiName)}&osm_tag=place:suburb&limit=15`,
      ];

  try {
    const results = await Promise.allSettled(
      queries.map((url) => fetchJsonWithTimeout<{ features?: PhotonFeature[] }>(url, 4500))
    );
    const cityLower = cityName.trim().toLowerCase();
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const feat of r.value.features ?? []) {
        const props = feat.properties;
        if (!props) continue;
        if (meta.iso2 && props.countrycode && props.countrycode.toUpperCase() !== meta.iso2) {
          continue;
        }
        const candidates = [props.district, props.locality, props.name];
        for (const raw of candidates) {
          const clean = String(raw ?? '').split('ⵄ')[0].split('ⵜ')[0].trim();
          if (clean.length < 2 || clean.length > 60) continue;
          const lower = clean.toLowerCase();
          if (lower === cityLower || seen.has(lower)) continue;
          // Prefer actual district/suburb/neighbourhood/quarter values
          if (
            raw === props.name &&
            !['suburb', 'neighbourhood', 'quarter', 'borough', 'hamlet', 'village', 'city_district'].includes(
              props.osm_value ?? ''
            )
          ) {
            continue;
          }
          seen.add(lower);
          merged.push(clean);
        }
      }
    }
  } catch {
    // Keep curated list on error
  }

  neighborhoodsCache.set(key, merged);
  return merged;
}

/**
 * Live autocomplete search for ANY real neighborhood/quarter inside a city worldwide.
 * Uses French government BAN API in France and OpenStreetMap Photon globally.
 */
export async function searchNeighborhoodsLive(
  countryName: string,
  cityName: string,
  queryText: string
): Promise<string[]> {
  const q = queryText.trim();
  if (q.length < 2) return [];

  const meta = resolveCountryMeta(countryName);
  const results: string[] = [];
  const seen = new Set<string>();
  const cityLower = cityName.trim().toLowerCase();

  const add = (val?: string) => {
    const clean = String(val ?? '').split('ⵄ')[0].split('ⵜ')[0].trim();
    if (clean.length < 2 || clean.length > 60) return;
    const lower = clean.toLowerCase();
    if (lower === cityLower || seen.has(lower)) return;
    seen.add(lower);
    results.push(clean);
  };

  if (meta.iso2 === 'FR' || countryName.trim().toLowerCase() === 'france') {
    try {
      const json = await fetchJsonWithTimeout<{
        features?: Array<{ properties?: { name?: string; city?: string } }>;
      }>(
        `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(`${q} ${cityName}`)}&limit=10`,
        4000
      );
      for (const feat of json.features ?? []) {
        const fCity = feat.properties?.city?.toLowerCase() ?? '';
        if (!cityLower || fCity.includes(cityLower) || cityLower.includes(fCity)) {
          add(feat.properties?.name);
        }
      }
    } catch {
      // Fall through to Photon
    }
  }

  try {
    const bbox = await getCityBbox(countryName, cityName);
    const url = bbox
      ? `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=${bbox.join(',')}&limit=12`
      : `https://photon.komoot.io/api/?q=${encodeURIComponent(`${q}, ${cityName}, ${meta.apiName}`)}&limit=10`;
    const json = await fetchJsonWithTimeout<{ features?: PhotonFeature[] }>(url, 4000);
    for (const feat of json.features ?? []) {
      const props = feat.properties;
      if (!props) continue;
      if (meta.iso2 && props.countrycode && props.countrycode.toUpperCase() !== meta.iso2) continue;
      add(props.district);
      add(props.locality);
      add(props.name);
    }
  } catch {
    // Ignore
  }

  return results.slice(0, 12);
}

/**
 * Resolves real cities and their parent region/department directly from a postal code.
 * - France: geo.api.gouv.fr (e.g. 78130 -> Chapet & Les Mureaux, 78 - Yvelines).
 * - Global: Zippopotam.us (60+ countries) with Photon/OSM fallback.
 */
export async function lookupCitiesByPostalCode(
  countryName: string,
  rawPostalCode: string
): Promise<GeoPostalMatch[]> {
  const code = rawPostalCode.trim().replace(/\s+/g, '');
  if (code.length < 3) return [];

  const meta = resolveCountryMeta(countryName);
  const cacheKey = `${(meta.iso2 || countryName).toLowerCase()}__${code.toLowerCase()}`;
  const cached = postalCache.get(cacheKey);
  if (cached) return cached;

  const matches: GeoPostalMatch[] = [];
  const seen = new Set<string>();

  const pushMatch = (m: GeoPostalMatch) => {
    const k = `${m.region.toLowerCase()}__${m.city.toLowerCase()}`;
    if (!m.city.trim() || seen.has(k)) return;
    seen.add(k);
    matches.push(m);
  };

  // 1. Official French government API for exact commune + département matches
  if ((meta.iso2 === 'FR' || countryName.trim().toLowerCase() === 'france') && /^[0-9]{5}$/.test(code)) {
    try {
      const data = await fetchJsonWithTimeout<
        Array<{
          nom: string;
          codeDepartement?: string;
          departement?: { code: string; nom: string };
        }>
      >(
        `https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(code)}&fields=nom,code,codeDepartement,departement`,
        4500
      );
      if (Array.isArray(data) && data.length > 0) {
        for (const item of data) {
          const deptCode = item.departement?.code ?? item.codeDepartement ?? '';
          const deptName = item.departement?.nom ?? '';
          const regionLabel = deptCode && deptName ? `${deptCode} - ${deptName}` : deptCode || countryName;
          pushMatch({
            city: item.nom,
            region: regionLabel,
            regionCode: deptCode || undefined,
            postcode: code,
          });
        }
        matches.sort((a, b) => a.city.localeCompare(b.city, 'fr'));
        postalCache.set(cacheKey, matches);
        return matches;
      }
    } catch {
      // Fall through to Zippopotam
    }
  }

  // 2. Zippopotam.us (60+ countries worldwide)
  if (meta.iso2) {
    try {
      const json = await fetchJsonWithTimeout<{
        places?: Array<{
          'place name'?: string;
          state?: string;
          'state abbreviation'?: string;
        }>;
      }>(
        `https://api.zippopotam.us/${encodeURIComponent(meta.iso2.toLowerCase())}/${encodeURIComponent(code)}`,
        4000
      );
      if (Array.isArray(json.places) && json.places.length > 0) {
        for (const p of json.places) {
          const city = String(p['place name'] ?? '').trim();
          const state = String(p.state ?? '').trim();
          const abbr = String(p['state abbreviation'] ?? '').trim();
          if (!city) continue;
          pushMatch({
            city,
            region: state || countryName,
            regionCode: abbr || undefined,
            postcode: code,
          });
        }
        if (matches.length > 0) {
          postalCache.set(cacheKey, matches);
          return matches;
        }
      }
    } catch {
      // Fall through to Photon
    }
  }

  // 3. Photon / OpenStreetMap fallback (covers Morocco, Algeria, Tunisia, etc.)
  try {
    const json = await fetchJsonWithTimeout<{
      features?: Array<{
        properties?: {
          city?: string;
          name?: string;
          state?: string;
          county?: string;
          countrycode?: string;
          postcode?: string;
        };
      }>;
    }>(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(`${code} ${meta.apiName}`)}&limit=10`,
      4500
    );
    for (const f of json.features ?? []) {
      const p = f.properties;
      if (!p) continue;
      if (meta.iso2 && p.countrycode && p.countrycode.toUpperCase() !== meta.iso2) continue;
      const city = String(p.city || p.name || '').split('ⵄ')[0].split('ⵜ')[0].trim();
      const region = String(p.state || p.county || countryName).split('ⵄ')[0].split('ⵜ')[0].trim();
      if (!city) continue;
      pushMatch({
        city,
        region,
        postcode: String(p.postcode || code),
      });
    }
  } catch {
    // Ignore
  }

  if (matches.length > 0) {
    postalCache.set(cacheKey, matches);
  }
  return matches;
}

/**
 * Resolves real postal code(s) directly from a city/commune name.
 * - France: geo.api.gouv.fr (e.g. "Les Mureaux" -> 78130, "Paris" -> 75001..).
 * - Global: Photon/OSM fallback.
 */
export async function lookupPostalCodesByCity(
  countryName: string,
  rawCityName: string
): Promise<GeoPostalMatch[]> {
  const query = rawCityName.trim();
  if (query.length < 2) return [];

  const meta = resolveCountryMeta(countryName);
  const cacheKey = `city__${(meta.iso2 || countryName).toLowerCase()}__${query.toLowerCase()}`;
  const cached = postalCache.get(cacheKey);
  if (cached) return cached;

  const matches: GeoPostalMatch[] = [];
  const seen = new Set<string>();

  const pushMatch = (m: GeoPostalMatch) => {
    const cleanCity = m.city.trim();
    const cleanCode = m.postcode.trim();
    if (!cleanCity || !cleanCode) return;
    const k = `${cleanCity.toLowerCase()}__${cleanCode.toLowerCase()}`;
    if (seen.has(k)) return;
    seen.add(k);
    matches.push({ ...m, city: cleanCity, postcode: cleanCode });
  };

  // 1. Official French government API for exact commune -> postal code(s)
  if (meta.iso2 === 'FR' || countryName.trim().toLowerCase() === 'france') {
    try {
      const data = await fetchJsonWithTimeout<
        Array<{
          nom: string;
          codesPostaux?: string[];
          codeDepartement?: string;
          departement?: { code: string; nom: string };
        }>
      >(
        `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(query)}&fields=nom,codesPostaux,codeDepartement,departement&boost=population&limit=10`,
        4500
      );
      if (Array.isArray(data) && data.length > 0) {
        for (const item of data) {
          const deptCode = item.departement?.code ?? item.codeDepartement ?? '';
          const deptName = item.departement?.nom ?? '';
          const regionLabel = deptCode && deptName ? `${deptCode} - ${deptName}` : deptCode || countryName;
          const codes = Array.isArray(item.codesPostaux) ? item.codesPostaux : [];
          for (const pc of codes) {
            if (matches.length >= 24) break;
            pushMatch({
              city: item.nom,
              region: regionLabel,
              regionCode: deptCode || undefined,
              postcode: String(pc),
            });
          }
          if (matches.length >= 24) break;
        }
        if (matches.length > 0) {
          postalCache.set(cacheKey, matches);
          return matches;
        }
      }
    } catch {
      // Fall through to Photon
    }
  }

  // 2. Photon / OpenStreetMap fallback for all countries worldwide
  try {
    const json = await fetchJsonWithTimeout<{
      features?: Array<{
        properties?: {
          city?: string;
          name?: string;
          state?: string;
          county?: string;
          countrycode?: string;
          postcode?: string;
        };
      }>;
    }>(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(`${query} ${meta.apiName}`)}&limit=15`,
      4500
    );
    for (const f of json.features ?? []) {
      const p = f.properties;
      if (!p || !p.postcode) continue;
      if (meta.iso2 && p.countrycode && p.countrycode.toUpperCase() !== meta.iso2) continue;
      const city = String(p.city || p.name || '').split('ⵄ')[0].split('ⵜ')[0].trim();
      const region = String(p.state || p.county || countryName).split('ⵄ')[0].split('ⵜ')[0].trim();
      if (!city) continue;
      pushMatch({
        city,
        region,
        postcode: String(p.postcode).trim(),
      });
      if (matches.length >= 20) break;
    }
  } catch {
    // Ignore
  }

  if (matches.length > 0) {
    postalCache.set(cacheKey, matches);
  }
  return matches;
}

