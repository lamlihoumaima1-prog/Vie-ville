import { ALL_CITIES_VALUE } from '../types';
import {
  fetchOfficialAdministrations,
  resolveFrenchInseeCode,
  type OfficialAdminContact,
} from './adminDirectoryService';
import {
  fetchRealCityBusinesses,
  type RealCityBusiness,
} from './businessDirectoryService';
import { STORE_CATALOGS, getStoresForCountry, type StoreCatalogEntry } from './storeCatalogs';

export interface OfficialPortalEntry {
  id: string;
  name: { fr: string; ar: string; en: string };
  category: { fr: string; ar: string; en: string };
  countries: string[];
  websiteUrl: string;
  keywords: string[];
}

export const OFFICIAL_PORTALS: OfficialPortalEntry[] = [
  {
    id: 'caf',
    name: {
      fr: "CAF — Caisse d'Allocations Familiales",
      ar: 'لاكاف (CAF) — صندوق التعويضات العائلية',
      en: 'CAF — Family Allowance Office',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://www.caf.fr',
    keywords: [
      'caf',
      'لاكاف',
      'لا كاف',
      'كاف',
      'allocations',
      'allocations familiales',
      'apl',
      'rsa',
      'prime activite',
    ],
  },
  {
    id: 'francetravail',
    name: {
      fr: 'France Travail (ex Pôle Emploi)',
      ar: 'فرانس ترافاي (Pôle Emploi) — مكتب التشغيل',
      en: 'France Travail (Employment Agency)',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://www.francetravail.fr',
    keywords: [
      'france travail',
      'pole emploi',
      'pôle emploi',
      'بولي امبلوا',
      'بول امبلوا',
      'فرانس ترافاي',
      'شغل',
      'chomage',
      'emploi',
    ],
  },
  {
    id: 'ameli',
    name: {
      fr: 'Ameli / CPAM — Assurance Maladie',
      ar: 'أميلي (CPAM) — التأمين الصحي',
      en: 'Ameli / CPAM — Health Insurance',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://www.ameli.fr',
    keywords: [
      'cpam',
      'ameli',
      'سيكيوريتي',
      'الضمان الاجتماعي',
      'أميلي',
      'اميلي',
      'كارت فيتال',
      'carte vitale',
      'assurance maladie',
      'secu',
    ],
  },
  {
    id: 'impots',
    name: {
      fr: 'Impôts — Finances Publiques',
      ar: 'الضرائب (Impôts) — المالية العمومية',
      en: 'Tax Office (Finances Publiques)',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://www.impots.gouv.fr',
    keywords: [
      'impot',
      'impots',
      'impôts',
      'لامبو',
      'الضرائب',
      'ضرائب',
      'finances publiques',
      'tresor public',
      'sip',
    ],
  },
  {
    id: 'service_public',
    name: {
      fr: 'Service-Public.fr — Démarches & Mairies',
      ar: 'الخدمة العمومية والبلديات (Service-Public)',
      en: 'Service-Public.fr — Civic Portal',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://www.service-public.fr',
    keywords: ['service public', 'mairie', 'البلدية', 'بلدية', 'لاميري', 'prefecture', 'بريفكتور', 'الولاية'],
  },
  {
    id: 'laposte',
    name: {
      fr: 'La Poste — Bureau de poste & Colis',
      ar: 'البريد (La Poste)',
      en: 'La Poste — Post Office',
    },
    category: { fr: 'Service Public', ar: 'مرفق عمومي', en: 'Public Service' },
    countries: ['France'],
    websiteUrl: 'https://www.laposte.fr',
    keywords: ['la poste', 'poste', 'لابوسط', 'البريد', 'بريد', 'colis'],
  },
  {
    id: 'ants',
    name: {
      fr: 'ANTS — Passeport, Carte grise, Permis',
      ar: 'الوثائق الرسمية (ANTS) — الجواز ورخصة السياقة',
      en: 'ANTS — ID, Driving License & Vehicle Registration',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['France'],
    websiteUrl: 'https://ants.gouv.fr',
    keywords: ['ants', 'passeport', 'carte identite', 'carte grise', 'permis', 'باسبور', 'جواز السفر', 'البطاقة'],
  },
  {
    id: 'cnss_ma',
    name: {
      fr: 'CNSS Maroc — Sécurité Sociale',
      ar: 'الصندوق الوطني للضمان الاجتماعي (CNSS)',
      en: 'CNSS Morocco — Social Security',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['Morocco'],
    websiteUrl: 'https://www.cnss.ma',
    keywords: ['cnss', 'الضمان الاجتماعي', 'ضمان', 'amo'],
  },
  {
    id: 'idarati_ma',
    name: {
      fr: 'Idarati.ma — Services Administratifs Maroc',
      ar: 'إدارتي (Idarati) — المساطر الإدارية',
      en: 'Idarati.ma — Morocco Public Services',
    },
    category: { fr: 'Administration', ar: 'إدارة عمومية', en: 'Administration' },
    countries: ['Morocco'],
    websiteUrl: 'https://www.idarati.ma',
    keywords: ['idarati', 'إدارتي', 'المقاطعة', 'البلدية', 'الجماعة', 'العمالة', 'مصلحة'],
  },
];

const QUERY_ALIASES: Array<{ triggers: string[]; targets: string[] }> = [
  { triggers: ['لاكاف', 'لا كاف', 'كاف', 'caf'], targets: ['caf', "caisse d'allocations familiales", 'allocations familiales'] },
  { triggers: ['بولي امبلوا', 'بول امبلوا', 'فرانس ترافاي', 'france travail', 'pole emploi', 'pôle emploi'], targets: ['france travail', 'pole emploi'] },
  { triggers: ['اميلي', 'أميلي', 'سيكيوريتي', 'الضمان الاجتماعي', 'cpam', 'ameli'], targets: ['cpam', 'assurance maladie', 'ameli'] },
  { triggers: ['البلدية', 'بلدية', 'لاميري', 'mairie', 'جماعة', 'مقاطعة'], targets: ['mairie', 'hotel de ville', 'commune'] },
  { triggers: ['الضرائب', 'ضرائب', 'لامبو', 'impots', 'impôts'], targets: ['finances publiques', 'impots', 'tresor public'] },
  { triggers: ['الولاية', 'بريفكتور', 'العمالة', 'prefecture', 'préfecture'], targets: ['prefecture', 'sous-prefecture'] },
  { triggers: ['الشرطة', 'شرطة', 'بوليس', 'كوميساريا', 'police'], targets: ['commissariat', 'police'] },
  { triggers: ['البريد', 'بريد', 'لابوسط', 'poste'], targets: ['la poste', 'poste'] },
  { triggers: ['ليدل', 'lidl'], targets: ['lidl'] },
  { triggers: ['اوشان', 'أوشان', 'auchan'], targets: ['auchan'] },
  { triggers: ['كارفور', 'carrefour'], targets: ['carrefour'] },
  { triggers: ['لوكلير', 'لوكليرك', 'leclerc'], targets: ['leclerc'] },
  { triggers: ['انترمارشي', 'intermarche', 'intermarché'], targets: ['intermarche'] },
  { triggers: ['الدي', 'ألدي', 'aldi'], targets: ['aldi'] },
  { triggers: ['اكشن', 'أكشن', 'action'], targets: ['action'] },
  { triggers: ['كيابي', 'kiabi'], targets: ['kiabi'] },
  { triggers: ['زارا', 'zara'], targets: ['zara'] },
  { triggers: ['ديكاتلون', 'decathlon'], targets: ['decathlon'] },
  { triggers: ['ايكيا', 'إيكيا', 'ikea'], targets: ['ikea'] },
  { triggers: ['ليروي', 'ليروي ميرلين', 'leroy'], targets: ['leroy merlin'] },
  { triggers: ['فناك', 'fnac'], targets: ['fnac'] },
  { triggers: ['سيفورا', 'sephora'], targets: ['sephora'] },
  { triggers: ['مرجان', 'marjane'], targets: ['marjane'] },
  { triggers: ['بيم', 'bim'], targets: ['bim'] },
  { triggers: ['صيدلية', 'فارماسي', 'pharmacie'], targets: ['pharmacie', 'pharmacy'] },
  { triggers: ['طبيب', 'دكتور', 'عيادة', 'medecin', 'docteur'], targets: ['medecin', 'docteur', 'cabinet medical'] },
  { triggers: ['كهربائي', 'electricien', 'électricien'], targets: ['electricien', 'electricite'] },
  { triggers: ['سباك', 'رصاص', 'plombier'], targets: ['plombier', 'plomberie'] },
  { triggers: ['حرفي', 'artisan'], targets: ['artisan'] },
  { triggers: ['مخبزة', 'فرن', 'boulangerie'], targets: ['boulangerie'] },
  { triggers: ['جزار', 'بوشري', 'boucherie'], targets: ['boucherie'] },
  { triggers: ['مطعم', 'ريسطو', 'restaurant'], targets: ['restaurant'] },
  { triggers: ['بنك', 'بنكة', 'banque'], targets: ['banque'] },
];

export function expandDirectoryQueryTerms(rawQuery: string): string[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const out = new Set<string>([q]);
  for (const group of QUERY_ALIASES) {
    if (group.triggers.some((t) => q.includes(t) || t.includes(q))) {
      for (const target of group.targets) {
        out.add(target);
      }
    }
  }
  return Array.from(out);
}

export function getOfficialPortalsForCountry(country: string): OfficialPortalEntry[] {
  const normCountry = country.trim().toLowerCase();
  const pool = OFFICIAL_PORTALS.filter(
    (p) => p.countries.includes('*') || p.countries.some((c) => c.toLowerCase() === normCountry)
  );
  return pool.length > 0 ? pool : OFFICIAL_PORTALS;
}

export function matchOfficialPortals(rawQuery: string, country: string): OfficialPortalEntry[] {
  const terms = expandDirectoryQueryTerms(rawQuery);
  if (terms.length === 0) return [];
  const candidates = getOfficialPortalsForCountry(country);
  return candidates.filter((portal) =>
    terms.some(
      (term) =>
        portal.name.fr.toLowerCase().includes(term) ||
        portal.name.ar.toLowerCase().includes(term) ||
        portal.keywords.some((kw) => kw.toLowerCase().includes(term) || term.includes(kw.toLowerCase()))
    )
  );
}

export function matchDirectoryStores(rawQuery: string, country: string): StoreCatalogEntry[] {
  const terms = expandDirectoryQueryTerms(rawQuery);
  if (terms.length === 0) return [];
  const matchesTerm = (store: StoreCatalogEntry) =>
    terms.some(
      (term) =>
        store.name.toLowerCase().includes(term) ||
        store.keywords.some((kw) => kw.toLowerCase().includes(term) || term.includes(kw.toLowerCase()))
    );
  const countryMatches = getStoresForCountry(country).filter(matchesTerm);
  if (countryMatches.length > 0) return countryMatches;
  return STORE_CATALOGS.filter(matchesTerm);
}

interface ServicePublicSearchRecord {
  nom?: string;
  adresse?: string;
  telephone?: string;
  adresse_courriel?: string | null;
  site_internet?: string;
}

function parseJsonArr<T>(raw?: string | null): T[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function fetchDepartmentFrenchAdmins(
  deptPrefix: string,
  searchTerms: string[]
): Promise<OfficialAdminContact[]> {
  const primaryTerms = searchTerms
    .filter((t) => /^[a-z0-9\s'-]+$/i.test(t) && t.length >= 2)
    .slice(0, 2);
  if (primaryTerms.length === 0) return [];

  const out: OfficialAdminContact[] = [];
  const seen = new Set<string>();

  await Promise.allSettled(
    primaryTerms.map(async (term) => {
      const safeTerm = term.replace(/"/g, '');
      const whereClause = `startswith(code_insee_commune, "${deptPrefix}") AND search(nom, "${safeTerm}")`;
      const url = `https://api-lannuaire.service-public.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records?where=${encodeURIComponent(
        whereClause
      )}&select=nom,adresse,telephone,adresse_courriel,site_internet&limit=12`;

      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return;
        const json = (await res.json()) as { results?: ServicePublicSearchRecord[] };
        for (let i = 0; i < (json.results ?? []).length; i++) {
          const rec = json.results![i];
          const name = String(rec.nom ?? '').trim();
          if (!name || seen.has(name.toLowerCase())) continue;
          seen.add(name.toLowerCase());

          const addrItems = parseJsonArr<{
            complement1?: string;
            complement2?: string;
            numero_voie?: string;
            service_distribution?: string;
            code_postal?: string;
            nom_commune?: string;
          }>(rec.adresse);
          const first = addrItems[0];
          const address = first
            ? [
                first.complement1,
                first.complement2,
                first.numero_voie,
                first.service_distribution,
                [first.code_postal, first.nom_commune].filter(Boolean).join(' '),
              ]
                .map((p) => String(p ?? '').trim())
                .filter(Boolean)
                .join(', ')
            : '';

          const phoneItems = parseJsonArr<{ valeur?: string; description?: string }>(rec.telephone);
          const phones: Array<{ value: string; description?: string }> = [];
          const seenPhones = new Set<string>();
          for (const ph of phoneItems) {
            const val = String(ph.valeur ?? '').trim();
            if (!val || seenPhones.has(val)) continue;
            seenPhones.add(val);
            phones.push({
              value: val,
              description: String(ph.description ?? '').trim() || undefined,
            });
          }

          const webItems = parseJsonArr<{ valeur?: string }>(rec.site_internet);
          const websiteRaw = String(webItems[0]?.valeur ?? '').trim();
          const website =
            websiteRaw.startsWith('https://') || websiteRaw.startsWith('http://') ? websiteRaw : '';
          const emailRaw = String(rec.adresse_courriel ?? '').trim();

          out.push({
            id: `dept_fr_${deptPrefix}_${i}_${name.slice(0, 10)}`,
            name,
            address,
            phones,
            email: emailRaw.includes('@') ? emailRaw : '',
            website,
            source: 'service-public.fr',
          });
        }
      } catch {
        // Ignore transient network timeouts
      } finally {
        window.clearTimeout(timer);
      }
    })
  );

  return out;
}

export interface DirectorySearchResult {
  portals: OfficialPortalEntry[];
  stores: StoreCatalogEntry[];
  admins: OfficialAdminContact[];
  businesses: RealCityBusiness[];
}

export async function runUnifiedDirectorySearch(params: {
  query: string;
  country: string;
  region: string;
  city: string;
  postalCode?: string;
}): Promise<DirectorySearchResult> {
  const { query, country, region, city, postalCode } = params;
  const terms = expandDirectoryQueryTerms(query);
  if (terms.length === 0) {
    return { portals: [], stores: [], admins: [], businesses: [] };
  }

  const portals = matchOfficialPortals(query, country);
  const stores = matchDirectoryStores(query, country);

  const hasCity = Boolean(city && city !== ALL_CITIES_VALUE);
  const isFrance = country.trim().toLowerCase() === 'france';
  const bizQuery =
    stores[0]?.searchQuery ||
    terms.find((t) => /^[a-z0-9\s'-]+$/i.test(t) && t !== query.trim().toLowerCase()) ||
    query.trim();

  let admins: OfficialAdminContact[] = [];
  let businesses: RealCityBusiness[] = [];

  if (hasCity) {
    const [cityAdmins, cityBiz] = await Promise.all([
      fetchOfficialAdministrations(country, region, city, postalCode),
      fetchRealCityBusinesses(country, region, city, postalCode, bizQuery),
    ]);

    const matchedCityAdmins = cityAdmins.filter((a) =>
      terms.some((term) =>
        `${a.name} ${a.address} ${a.email}`.toLowerCase().includes(term)
      )
    );

    if (isFrance && matchedCityAdmins.length === 0) {
      const insee = await resolveFrenchInseeCode(city, region, postalCode);
      const dept = insee ? (insee.startsWith('97') ? insee.slice(0, 3) : insee.slice(0, 2)) : '';
      if (dept) {
        const deptAdmins = await fetchDepartmentFrenchAdmins(dept, terms);
        admins = deptAdmins;
      }
    } else {
      admins = matchedCityAdmins;
    }

    businesses = cityBiz;
  }

  return { portals, stores, admins, businesses };
}
