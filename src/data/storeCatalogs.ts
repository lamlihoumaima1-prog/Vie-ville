export type StoreSector =
  | 'supermarket'
  | 'clothing'
  | 'home'
  | 'sport'
  | 'tech'
  | 'beauty';

export interface StoreCatalogEntry {
  id: string;
  name: string;
  sector: StoreSector;
  countries: string[]; // '*' means globally available
  websiteUrl: string;
  catalogUrl: string;
  appUrl: string;
  keywords: string[];
  accentBg: string;
  accentText: string;
  searchQuery: string;
}

export const STORE_CATALOGS: StoreCatalogEntry[] = [
  // ---------- Supermarkets & Discount ----------
  {
    id: 'auchan',
    name: 'Auchan',
    sector: 'supermarket',
    countries: ['France', 'Luxembourg', 'Poland', 'Portugal', 'Romania', 'Spain'],
    websiteUrl: 'https://www.auchan.fr',
    catalogUrl: 'https://catalogue.auchan.fr',
    appUrl: 'https://play.google.com/store/search?q=Auchan+France&c=apps',
    keywords: ['auchan', 'اوشان', 'أوشان', 'supermarche', 'supermarket', 'courses', 'promo', 'catalogue', 'سوبرماركت'],
    accentBg: 'bg-red-50',
    accentText: 'text-red-700',
    searchQuery: 'Auchan',
  },
  {
    id: 'carrefour',
    name: 'Carrefour',
    sector: 'supermarket',
    countries: ['France', 'Belgium', 'Spain', 'Italy', 'Poland', 'Romania'],
    websiteUrl: 'https://www.carrefour.fr',
    catalogUrl: 'https://www.carrefour.fr/catalogue',
    appUrl: 'https://play.google.com/store/search?q=Carrefour&c=apps',
    keywords: ['carrefour', 'كارفور', 'supermarche', 'supermarket', 'courses', 'promo', 'catalogue', 'سوبرماركت'],
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-700',
    searchQuery: 'Carrefour',
  },
  {
    id: 'lidl',
    name: 'Lidl',
    sector: 'supermarket',
    countries: ['France', 'Belgium', 'Germany', 'Spain', 'Italy', 'United Kingdom', 'Netherlands', 'Portugal', 'Poland'],
    websiteUrl: 'https://www.lidl.fr',
    catalogUrl: 'https://www.lidl.fr/c/catalogues-lidl/s10008360',
    appUrl: 'https://play.google.com/store/search?q=Lidl+Plus&c=apps',
    keywords: ['lidl', 'ليدل', 'discount', 'supermarche', 'promo', 'catalogue', 'lidl plus', 'عروض'],
    accentBg: 'bg-amber-50',
    accentText: 'text-blue-800',
    searchQuery: 'Lidl',
  },
  {
    id: 'leclerc',
    name: 'E.Leclerc',
    sector: 'supermarket',
    countries: ['France'],
    websiteUrl: 'https://www.e.leclerc',
    catalogUrl: 'https://www.e.leclerc/e/catalogues',
    appUrl: 'https://play.google.com/store/search?q=Mon+E.Leclerc&c=apps',
    keywords: ['leclerc', 'e.leclerc', 'لوكلير', 'supermarche', 'courses', 'promo', 'catalogue', 'سوبرماركت'],
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
    searchQuery: 'Leclerc',
  },
  {
    id: 'intermarche',
    name: 'Intermarché',
    sector: 'supermarket',
    countries: ['France', 'Belgium', 'Portugal', 'Poland'],
    websiteUrl: 'https://www.intermarche.com',
    catalogUrl: 'https://www.intermarche.com/enseigne/bons-plans/catalogues',
    appUrl: 'https://play.google.com/store/search?q=Intermarche&c=apps',
    keywords: ['intermarche', 'intermarché', 'انترمارشي', 'supermarche', 'promo', 'catalogue'],
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-700',
    searchQuery: 'Intermarche',
  },
  {
    id: 'aldi',
    name: 'Aldi',
    sector: 'supermarket',
    countries: ['France', 'Belgium', 'Germany', 'Spain', 'United Kingdom', 'United States', 'Netherlands'],
    websiteUrl: 'https://www.aldi.fr',
    catalogUrl: 'https://www.aldi.fr/offres-et-bons-plans/catalogues.html',
    appUrl: 'https://play.google.com/store/search?q=ALDI+France&c=apps',
    keywords: ['aldi', 'الدي', 'ألدي', 'discount', 'promo', 'catalogue', 'supermarche'],
    accentBg: 'bg-blue-50',
    accentText: 'text-indigo-800',
    searchQuery: 'Aldi',
  },
  {
    id: 'action',
    name: 'Action',
    sector: 'home',
    countries: ['France', 'Belgium', 'Germany', 'Netherlands', 'Spain', 'Italy', 'Poland', 'Luxembourg'],
    websiteUrl: 'https://www.action.com/fr-fr/',
    catalogUrl: 'https://www.action.com/fr-fr/promos-de-la-semaine/',
    appUrl: 'https://play.google.com/store/search?q=Action+app&c=apps',
    keywords: ['action', 'أكشن', 'اکشن', 'maison', 'discount', 'promo', 'deko', 'deco', 'بزار'],
    accentBg: 'bg-cyan-50',
    accentText: 'text-cyan-800',
    searchQuery: 'Action',
  },
  // ---------- Morocco supermarkets ----------
  {
    id: 'marjane',
    name: 'Marjane',
    sector: 'supermarket',
    countries: ['Morocco'],
    websiteUrl: 'https://www.marjane.ma',
    catalogUrl: 'https://www.marjane.ma/catalogues',
    appUrl: 'https://play.google.com/store/search?q=Marjane+Mall&c=apps',
    keywords: ['marjane', 'مرجان', 'supermarche', 'promo', 'catalogue', 'maroc'],
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-800',
    searchQuery: 'Marjane',
  },
  {
    id: 'carrefour_ma',
    name: 'Carrefour Maroc',
    sector: 'supermarket',
    countries: ['Morocco'],
    websiteUrl: 'https://www.carrefourmaroc.ma',
    catalogUrl: 'https://www.carrefourmaroc.ma/catalogues/',
    appUrl: 'https://play.google.com/store/search?q=Carrefour+Maroc&c=apps',
    keywords: ['carrefour', 'كارفور', 'maroc', 'promo', 'catalogue', 'labelvie'],
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-700',
    searchQuery: 'Carrefour',
  },
  {
    id: 'bim_ma',
    name: 'BIM',
    sector: 'supermarket',
    countries: ['Morocco', 'Turkey', 'Egypt'],
    websiteUrl: 'https://www.bim.ma',
    catalogUrl: 'https://www.bim.ma/default.aspx',
    appUrl: 'https://play.google.com/store/search?q=BIM+Maroc&c=apps',
    keywords: ['bim', 'بيم', 'discount', 'promo', 'catalogue', 'عروض'],
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-800',
    searchQuery: 'BIM',
  },
  {
    id: 'aswak',
    name: 'Aswak Assalam',
    sector: 'supermarket',
    countries: ['Morocco'],
    websiteUrl: 'https://www.aswakassalam.com',
    catalogUrl: 'https://www.aswakassalam.com',
    appUrl: 'https://play.google.com/store/search?q=Aswak+Assalam&c=apps',
    keywords: ['aswak', 'assalam', 'اسواق السلام', 'أسواق السلام', 'promo', 'catalogue'],
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    searchQuery: 'Aswak Assalam',
  },
  // ---------- Clothing & Fashion ----------
  {
    id: 'kiabi',
    name: 'Kiabi',
    sector: 'clothing',
    countries: ['France', 'Belgium', 'Spain', 'Italy', 'Morocco', 'Portugal'],
    websiteUrl: 'https://www.kiabi.com',
    catalogUrl: 'https://www.kiabi.com/promotions_402190',
    appUrl: 'https://play.google.com/store/search?q=Kiabi&c=apps',
    keywords: ['kiabi', 'كيابي', 'vetement', 'vetements', 'vêtements', 'ملابس', 'mode', 'clothing', 'fashion', 'habillage', 'enfants'],
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    searchQuery: 'Kiabi',
  },
  {
    id: 'zara',
    name: 'Zara',
    sector: 'clothing',
    countries: ['*'],
    websiteUrl: 'https://www.zara.com',
    catalogUrl: 'https://www.zara.com',
    appUrl: 'https://play.google.com/store/search?q=ZARA&c=apps',
    keywords: ['zara', 'زارا', 'vetement', 'vêtements', 'ملابس', 'mode', 'clothing', 'fashion'],
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-900',
    searchQuery: 'Zara',
  },
  {
    id: 'hm',
    name: 'H&M',
    sector: 'clothing',
    countries: ['*'],
    websiteUrl: 'https://www2.hm.com',
    catalogUrl: 'https://www2.hm.com',
    appUrl: 'https://play.google.com/store/search?q=H%26M&c=apps',
    keywords: ['h&m', 'hm', 'اتش اند ام', 'vetement', 'vêtements', 'ملابس', 'mode', 'clothing', 'fashion'],
    accentBg: 'bg-red-50',
    accentText: 'text-red-700',
    searchQuery: 'H&M',
  },
  {
    id: 'lcwaikiki',
    name: 'LC Waikiki',
    sector: 'clothing',
    countries: ['Morocco', 'Algeria', 'Tunisia', 'Turkey', 'Egypt', 'France'],
    websiteUrl: 'https://www.lcwaikiki.com',
    catalogUrl: 'https://www.lcwaikiki.com',
    appUrl: 'https://play.google.com/store/search?q=LC+Waikiki&c=apps',
    keywords: ['lc waikiki', 'waikiki', 'وايكيكي', 'vetement', 'vêtements', 'ملابس', 'mode', 'clothing'],
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-700',
    searchQuery: 'LC Waikiki',
  },
  {
    id: 'primark',
    name: 'Primark',
    sector: 'clothing',
    countries: ['France', 'Belgium', 'Spain', 'Italy', 'Germany', 'United Kingdom', 'United States', 'Netherlands'],
    websiteUrl: 'https://www.primark.com',
    catalogUrl: 'https://www.primark.com',
    appUrl: 'https://play.google.com/store/search?q=Primark&c=apps',
    keywords: ['primark', 'بريمارك', 'vetement', 'vêtements', 'ملابس', 'mode', 'clothing', 'discount'],
    accentBg: 'bg-cyan-50',
    accentText: 'text-cyan-700',
    searchQuery: 'Primark',
  },
  // ---------- Sport ----------
  {
    id: 'decathlon',
    name: 'Decathlon',
    sector: 'sport',
    countries: ['*'],
    websiteUrl: 'https://www.decathlon.fr',
    catalogUrl: 'https://www.decathlon.fr/deals',
    appUrl: 'https://play.google.com/store/search?q=Decathlon&c=apps',
    keywords: ['decathlon', 'ديكاتلون', 'sport', 'رياضة', 'ملابس رياضية', 'vetement sport', 'chaussures'],
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-700',
    searchQuery: 'Decathlon',
  },
  // ---------- Home / DIY ----------
  {
    id: 'leroymerlin',
    name: 'Leroy Merlin',
    sector: 'home',
    countries: ['France', 'Spain', 'Italy', 'Portugal', 'Poland', 'Romania'],
    websiteUrl: 'https://www.leroymerlin.fr',
    catalogUrl: 'https://www.leroymerlin.fr/produits/promotions/',
    appUrl: 'https://play.google.com/store/search?q=Leroy+Merlin&c=apps',
    keywords: ['leroy', 'leroy merlin', 'ليروي ميرلين', 'bricolage', 'maison', 'بناء', 'منزل', 'home', 'diy'],
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    searchQuery: 'Leroy Merlin',
  },
  {
    id: 'ikea',
    name: 'IKEA',
    sector: 'home',
    countries: ['*'],
    websiteUrl: 'https://www.ikea.com',
    catalogUrl: 'https://www.ikea.com',
    appUrl: 'https://play.google.com/store/search?q=IKEA&c=apps',
    keywords: ['ikea', 'ايكيا', 'إيكيا', 'meuble', 'maison', 'اثاث', 'أثاث', 'furniture', 'home'],
    accentBg: 'bg-amber-50',
    accentText: 'text-blue-800',
    searchQuery: 'IKEA',
  },
  // ---------- Tech & Electronics ----------
  {
    id: 'boulanger',
    name: 'Boulanger',
    sector: 'tech',
    countries: ['France'],
    websiteUrl: 'https://www.boulanger.com',
    catalogUrl: 'https://www.boulanger.com/evenement/bons-plans',
    appUrl: 'https://play.google.com/store/search?q=Boulanger&c=apps',
    keywords: ['boulanger', 'electromenager', 'إلكترونيات', 'high-tech', 'tv', 'phone', 'tech'],
    accentBg: 'bg-orange-50',
    accentText: 'text-orange-700',
    searchQuery: 'Boulanger',
  },
  {
    id: 'fnac',
    name: 'Fnac',
    sector: 'tech',
    countries: ['France', 'Belgium', 'Spain', 'Portugal', 'Switzerland'],
    websiteUrl: 'https://www.fnac.com',
    catalogUrl: 'https://www.fnac.com/bons-plans',
    appUrl: 'https://play.google.com/store/search?q=Fnac&c=apps',
    keywords: ['fnac', 'فناك', 'tech', 'pc', 'livres', 'كتب', 'إلكترونيات', 'electronics'],
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    searchQuery: 'Fnac',
  },
  {
    id: 'electroplanet',
    name: 'Electroplanet',
    sector: 'tech',
    countries: ['Morocco'],
    websiteUrl: 'https://www.electroplanet.ma',
    catalogUrl: 'https://www.electroplanet.ma/promotions',
    appUrl: 'https://play.google.com/store/search?q=Electroplanet&c=apps',
    keywords: ['electroplanet', 'إلكتروبلانيت', 'electromenager', 'إلكترونيات', 'tv', 'phone', 'maroc'],
    accentBg: 'bg-orange-50',
    accentText: 'text-orange-700',
    searchQuery: 'Electroplanet',
  },
  // ---------- Beauty ----------
  {
    id: 'sephora',
    name: 'Sephora',
    sector: 'beauty',
    countries: ['*'],
    websiteUrl: 'https://www.sephora.fr',
    catalogUrl: 'https://www.sephora.fr/bons-plans/',
    appUrl: 'https://play.google.com/store/search?q=Sephora&c=apps',
    keywords: ['sephora', 'سيفورا', 'parfum', 'beaute', 'beauté', 'عطور', 'تجميل', 'beauty', 'cosmetics'],
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-900',
    searchQuery: 'Sephora',
  },
];

export function getStoresForCountry(country: string): StoreCatalogEntry[] {
  const normalized = country.trim().toLowerCase();
  const matched = STORE_CATALOGS.filter(
    (s) =>
      s.countries.includes('*') ||
      s.countries.some((c) => c.toLowerCase() === normalized)
  );
  // Deduplicate by brand name (e.g. Carrefour vs Carrefour Maroc)
  return matched.length > 0 ? matched : STORE_CATALOGS.filter((s) => s.countries.includes('*'));
}

export function matchStoresByQuery(query: string, country: string): StoreCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const pool = getStoresForCountry(country);
  return pool.filter((s) => {
    if (s.name.toLowerCase().includes(q)) return true;
    return s.keywords.some((kw) => kw.toLowerCase().includes(q));
  });
}
