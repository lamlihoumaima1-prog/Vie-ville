import { resolveFrenchInseeCode } from './adminDirectoryService';

export interface RealCityBusiness {
  id: string;
  name: string;
  address: string;
  neighborhood: string;
  siret: string;
  sector: string;
  phone: string;
  email: string;
  website: string;
  source: 'recherche-entreprises.api.gouv.fr' | 'openstreetmap';
}

interface RawMatchingEtab {
  siret?: string;
  adresse?: string;
  libelle_commune?: string;
  code_postal?: string;
  activite_principale?: string;
  etat_administratif?: string;
}

interface RawEnterprise {
  siren?: string;
  nom_complet?: string;
  activite_principale?: string;
  section_activite_principale?: string;
  matching_etablissements?: RawMatchingEtab[];
  siege?: RawMatchingEtab;
}

const SECTION_LABELS: Record<string, string> = {
  G: 'Commerce / Boutique',
  I: 'Restaurant / Hôtel',
  F: 'Artisanat / BTP',
  Q: 'Santé / Pharmacie',
  S: 'Services',
  H: 'Transport',
  C: 'Industrie / Fabrication',
  M: 'Cabinet / Conseil',
  K: 'Banque / Assurance',
  L: 'Immobilier',
  P: 'Enseignement',
  N: 'Services aux entreprises',
};

const bizCache = new Map<string, RealCityBusiness[]>();

async function fetchJson<T>(url: string, timeoutMs = 6500): Promise<T> {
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

function mapFrenchEnterprise(r: RawEnterprise, idx: number): RealCityBusiness | null {
  const name = String(r.nom_complet ?? '').trim();
  if (!name) return null;

  const etab =
    (r.matching_etablissements ?? []).find(
      (e) => e.adresse && e.adresse !== '[PROTÉGÉ]' && e.etat_administratif !== 'F'
    ) ??
    r.matching_etablissements?.[0] ??
    r.siege;

  const rawAddress = String(etab?.adresse ?? '').trim();
  const address = rawAddress === '[PROTÉGÉ]' ? '' : rawAddress;
  const siret = String(etab?.siret ?? r.siren ?? '').trim();
  const sectionCode = String(r.section_activite_principale ?? '').trim().toUpperCase();
  const sector =
    SECTION_LABELS[sectionCode] ??
    String(etab?.activite_principale ?? r.activite_principale ?? '').trim();

  return {
    id: `fr_biz_${siret || idx}`,
    name,
    address,
    neighborhood: '',
    siret,
    sector,
    phone: '',
    email: '',
    website: '',
    source: 'recherche-entreprises.api.gouv.fr',
  };
}

/**
 * Fetches real commercial businesses & projects registered in a city.
 * - France: official French Government registry (recherche-entreprises.api.gouv.fr)
 * - Global: OpenStreetMap (Photon) live business search
 * Never fabricates missing phone numbers or emails.
 */
export async function fetchRealCityBusinesses(
  countryName: string,
  regionName: string,
  cityName: string,
  postalCode?: string,
  queryText?: string
): Promise<RealCityBusiness[]> {
  const cleanCity = cityName.trim();
  const cleanQuery = (queryText ?? '').trim();
  if (!cleanCity) return [];

  const isFrance = countryName.trim().toLowerCase() === 'france';
  const cacheKey = `${countryName.toLowerCase()}__${regionName.toLowerCase()}__${cleanCity.toLowerCase()}__${postalCode ?? ''}__${cleanQuery.toLowerCase()}`;
  const cached = bizCache.get(cacheKey);
  if (cached) return cached;

  if (isFrance) {
    try {
      const insee = await resolveFrenchInseeCode(cleanCity, regionName, postalCode);
      const locationParam = insee
        ? `code_commune=${encodeURIComponent(insee)}`
        : `code_postal=${encodeURIComponent((postalCode ?? '').trim())}`;

      const hasLocationParam = insee || /^[0-9]{5}$/.test((postalCode ?? '').trim());
      if (!hasLocationParam) return [];

      const urls: string[] = cleanQuery
        ? [
            `https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(
              cleanQuery
            )}&${locationParam}&etat_administratif=A&per_page=25`,
          ]
        : [
            `https://recherche-entreprises.api.gouv.fr/search?${locationParam}&etat_administratif=A&section_activite_principale=G&per_page=15`,
            `https://recherche-entreprises.api.gouv.fr/search?${locationParam}&etat_administratif=A&section_activite_principale=I&per_page=10`,
            `https://recherche-entreprises.api.gouv.fr/search?${locationParam}&etat_administratif=A&section_activite_principale=Q&per_page=8`,
          ];

      const settled = await Promise.allSettled(
        urls.map((url) => fetchJson<{ results?: RawEnterprise[] }>(url, 7000))
      );

      const out: RealCityBusiness[] = [];
      const seen = new Set<string>();
      let idx = 0;

      for (const s of settled) {
        if (s.status !== 'fulfilled') continue;
        for (const r of s.value.results ?? []) {
          const mapped = mapFrenchEnterprise(r, idx++);
          if (!mapped) continue;
          const key = `${mapped.name.toLowerCase()}_${mapped.siret}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push(mapped);
        }
      }

      bizCache.set(cacheKey, out);
      return out;
    } catch {
      return [];
    }
  }

  // Outside France: OpenStreetMap (Photon) real local businesses
  try {
    const terms = cleanQuery
      ? [cleanQuery]
      : ['pharmacy', 'restaurant', 'supermarket', 'bakery', 'shop'];

    const settled = await Promise.allSettled(
      terms.map((term) =>
        fetchJson<{
          features?: Array<{
            properties?: {
              name?: string;
              street?: string;
              housenumber?: string;
              locality?: string;
              postcode?: string;
              city?: string;
              country?: string;
              osm_value?: string;
            };
          }>;
        }>(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(
            `${term} ${cleanCity} ${countryName}`
          )}&limit=${cleanQuery ? 12 : 5}`,
          4500
        )
      )
    );

    const out: RealCityBusiness[] = [];
    const seen = new Set<string>();
    let idx = 0;

    for (const s of settled) {
      if (s.status !== 'fulfilled') continue;
      for (const f of s.value.features ?? []) {
        const p = f.properties;
        if (!p?.name) continue;
        const name = String(p.name).split('ⵄ')[0].split('ⵜ')[0].trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());

        const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ');
        const cityLine = [p.postcode, p.city || cleanCity].filter(Boolean).join(' ');
        const address = [streetLine, cityLine, p.country || countryName]
          .filter(Boolean)
          .join(', ');

        out.push({
          id: `osm_biz_${idx++}`,
          name,
          address,
          neighborhood: String(p.locality ?? '').trim(),
          siret: '',
          sector: String(p.osm_value ?? '').replace(/_/g, ' '),
          phone: '',
          email: '',
          website: '',
          source: 'openstreetmap',
        });
      }
    }

    bizCache.set(cacheKey, out);
    return out;
  } catch {
    return [];
  }
}
