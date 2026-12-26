export interface OfficialAdminContact {
  id: string;
  name: string;
  address: string;
  phones: Array<{ value: string; description?: string }>;
  email: string;
  website: string;
  source: 'service-public.fr' | 'openstreetmap';
}

interface RawAddressItem {
  complement1?: string;
  complement2?: string;
  numero_voie?: string;
  service_distribution?: string;
  code_postal?: string;
  nom_commune?: string;
}

interface RawPhoneItem {
  valeur?: string;
  description?: string;
}

interface RawWebsiteItem {
  valeur?: string;
  libelle?: string;
}

interface ServicePublicRecord {
  nom?: string;
  adresse?: string;
  telephone?: string;
  adresse_courriel?: string | null;
  site_internet?: string;
}

const directoryCache = new Map<string, OfficialAdminContact[]>();

async function fetchJson<T>(url: string, timeoutMs = 6000): Promise<T> {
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

function safeParseArray<T>(raw?: string | null): T[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function formatFrenchAddress(raw?: string): string {
  const items = safeParseArray<RawAddressItem>(raw);
  const first = items[0];
  if (!first) return '';
  const parts = [
    first.complement1,
    first.complement2,
    first.numero_voie,
    first.service_distribution,
    [first.code_postal, first.nom_commune].filter(Boolean).join(' '),
  ]
    .map((p) => String(p ?? '').trim())
    .filter(Boolean);
  return parts.join(', ');
}

function parsePhones(raw?: string): Array<{ value: string; description?: string }> {
  const items = safeParseArray<RawPhoneItem>(raw);
  const seen = new Set<string>();
  const out: Array<{ value: string; description?: string }> = [];
  for (const item of items) {
    const value = String(item.valeur ?? '').trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    const description = String(item.description ?? '').trim() || undefined;
    out.push({ value, description });
  }
  return out;
}

function parseWebsite(raw?: string): string {
  const items = safeParseArray<RawWebsiteItem>(raw);
  const val = String(items[0]?.valeur ?? '').trim();
  if (val.startsWith('https://') || val.startsWith('http://')) return val;
  return '';
}

export async function resolveFrenchInseeCode(
  cityName: string,
  regionName: string,
  postalCode?: string
): Promise<string | null> {
  const deptCode = regionName.match(/^([0-9A-B]{2,3})\s*-/)?.[1];
  const cleanPostal = (postalCode ?? '').trim().replace(/\s+/g, '');

  try {
    if (/^[0-9]{5}$/.test(cleanPostal)) {
      const byPostal = await fetchJson<Array<{ nom: string; code: string }>>(
        `https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(cleanPostal)}&fields=nom,code`
      );
      const exact = byPostal.find(
        (c) => c.nom.toLowerCase() === cityName.trim().toLowerCase()
      );
      if (exact?.code) return exact.code;
      if (!cityName.trim() && byPostal[0]?.code) return byPostal[0].code;
    }

    const params = new URLSearchParams({
      nom: cityName,
      fields: 'nom,code,codeDepartement',
      limit: '5',
    });
    if (deptCode) params.set('codeDepartement', deptCode);

    const byName = await fetchJson<Array<{ nom: string; code: string }>>(
      `https://geo.api.gouv.fr/communes?${params.toString()}`
    );
    const exact = byName.find(
      (c) => c.nom.toLowerCase() === cityName.trim().toLowerCase()
    );
    return exact?.code ?? byName[0]?.code ?? null;
  } catch {
    return null;
  }
}

/**
 * Fetches real public administrations for a city.
 * - France: official French Government directory (api-lannuaire.service-public.fr)
 *   with real addresses, phone numbers, emails, and websites.
 * - Global: OpenStreetMap (Photon) public building lookup (addresses only when no official API is available).
 */
export async function fetchOfficialAdministrations(
  countryName: string,
  regionName: string,
  cityName: string,
  postalCode?: string
): Promise<OfficialAdminContact[]> {
  const cleanCity = cityName.trim();
  const isFrance = countryName.trim().toLowerCase() === 'france';
  if (!cleanCity) return [];

  const cacheKey = `${countryName.toLowerCase()}__${regionName.toLowerCase()}__${cleanCity.toLowerCase()}__${postalCode ?? ''}`;
  const cached = directoryCache.get(cacheKey);
  if (cached) return cached;

  if (isFrance) {
    try {
      const insee = await resolveFrenchInseeCode(cleanCity, regionName, postalCode);
      const whereClause = insee
        ? `code_insee_commune="${insee}"`
        : `nom_commune="${cleanCity.replace(/"/g, '')}"`;
      const url = `https://api-lannuaire.service-public.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records?where=${encodeURIComponent(
        whereClause
      )}&select=nom,adresse,telephone,adresse_courriel,site_internet&limit=50`;

      const json = await fetchJson<{ results?: ServicePublicRecord[] }>(url, 7000);
      const records = json.results ?? [];

      const contacts: OfficialAdminContact[] = [];
      const seenNames = new Set<string>();
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const name = String(rec.nom ?? '').trim();
        if (!name || seenNames.has(name.toLowerCase())) continue;
        seenNames.add(name.toLowerCase());

        const emailRaw = String(rec.adresse_courriel ?? '').trim();
        contacts.push({
          id: `fr_${insee ?? cleanCity}_${i}`,
          name,
          address: formatFrenchAddress(rec.adresse),
          phones: parsePhones(rec.telephone),
          email: emailRaw.includes('@') ? emailRaw : '',
          website: parseWebsite(rec.site_internet),
          source: 'service-public.fr',
        });
      }

      // Put Mairie first, then sort alphabetically
      contacts.sort((a, b) => {
        const aMairie = a.name.toLowerCase().includes('mairie') ? 0 : 1;
        const bMairie = b.name.toLowerCase().includes('mairie') ? 0 : 1;
        if (aMairie !== bMairie) return aMairie - bMairie;
        return a.name.localeCompare(b.name, 'fr');
      });

      directoryCache.set(cacheKey, contacts);
      return contacts;
    } catch {
      return [];
    }
  }

  // Non-France: real public administration buildings from OpenStreetMap (Photon)
  try {
    const terms = ['mairie', 'city hall', 'prefecture', 'municipality', 'police'];
    const results = await Promise.allSettled(
      terms.map((term) =>
        fetchJson<{
          features?: Array<{
            properties?: {
              name?: string;
              street?: string;
              housenumber?: string;
              postcode?: string;
              city?: string;
              country?: string;
            };
          }>;
        }>(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(
            `${term} ${cleanCity} ${countryName}`
          )}&limit=4`,
          4500
        )
      )
    );

    const contacts: OfficialAdminContact[] = [];
    const seen = new Set<string>();
    let idx = 0;

    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const f of r.value.features ?? []) {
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

        contacts.push({
          id: `osm_${idx++}`,
          name,
          address,
          phones: [],
          email: '',
          website: '',
          source: 'openstreetmap',
        });
      }
    }

    directoryCache.set(cacheKey, contacts);
    return contacts;
  } catch {
    return [];
  }
}
