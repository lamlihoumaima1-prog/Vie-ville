import type {
  CategoryColorKey,
  CategoryDefinition,
  CategoryIconName,
  CustomCategoryDoc,
  FilterCategoryId,
  PostCategoryId,
} from '../types';

export interface ColorPaletteOption {
  key: CategoryColorKey;
  hex: string;
  softBgClass: string;
  iconColorClass: string;
  activeClass: string;
  hoverClass: string;
  swatchClass: string;
}

export const COLOR_PALETTE: ColorPaletteOption[] = [
  {
    key: 'slate',
    hex: '#475569',
    softBgClass: 'bg-slate-100',
    iconColorClass: 'text-slate-600',
    activeClass: 'bg-slate-700 text-white border-slate-700',
    hoverClass: 'hover:bg-slate-100 hover:border-slate-300',
    swatchClass: 'bg-slate-600',
  },
  {
    key: 'emerald',
    hex: '#059669',
    softBgClass: 'bg-emerald-50',
    iconColorClass: 'text-emerald-700',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
    hoverClass: 'hover:bg-emerald-50/80 hover:border-emerald-200',
    swatchClass: 'bg-emerald-600',
  },
  {
    key: 'blue',
    hex: '#2563EB',
    softBgClass: 'bg-blue-50',
    iconColorClass: 'text-blue-700',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    hoverClass: 'hover:bg-blue-50/80 hover:border-blue-200',
    swatchClass: 'bg-blue-600',
  },
  {
    key: 'rose',
    hex: '#BE123C',
    softBgClass: 'bg-rose-50',
    iconColorClass: 'text-rose-700',
    activeClass: 'bg-rose-700 text-white border-rose-700',
    hoverClass: 'hover:bg-rose-50/80 hover:border-rose-200',
    swatchClass: 'bg-rose-700',
  },
  {
    key: 'mint',
    hex: '#10B981',
    softBgClass: 'bg-emerald-50',
    iconColorClass: 'text-emerald-600',
    activeClass: 'bg-emerald-500 text-white border-emerald-500',
    hoverClass: 'hover:bg-emerald-50/80 hover:border-emerald-200',
    swatchClass: 'bg-emerald-500',
  },
  {
    key: 'violet',
    hex: '#7C3AED',
    softBgClass: 'bg-violet-50',
    iconColorClass: 'text-violet-700',
    activeClass: 'bg-violet-600 text-white border-violet-600',
    hoverClass: 'hover:bg-violet-50/80 hover:border-violet-200',
    swatchClass: 'bg-violet-600',
  },
  {
    key: 'teal',
    hex: '#0D9488',
    softBgClass: 'bg-teal-50',
    iconColorClass: 'text-teal-700',
    activeClass: 'bg-teal-600 text-white border-teal-600',
    hoverClass: 'hover:bg-teal-50/80 hover:border-teal-200',
    swatchClass: 'bg-teal-600',
  },
  {
    key: 'sky',
    hex: '#0284C7',
    softBgClass: 'bg-sky-50',
    iconColorClass: 'text-sky-700',
    activeClass: 'bg-sky-600 text-white border-sky-600',
    hoverClass: 'hover:bg-sky-50/80 hover:border-sky-200',
    swatchClass: 'bg-sky-600',
  },
  {
    key: 'coral',
    hex: '#E11D48',
    softBgClass: 'bg-red-50',
    iconColorClass: 'text-red-600',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    hoverClass: 'hover:bg-red-50/80 hover:border-red-200',
    swatchClass: 'bg-rose-600',
  },
  {
    key: 'cyan',
    hex: '#0E7490',
    softBgClass: 'bg-cyan-50',
    iconColorClass: 'text-cyan-800',
    activeClass: 'bg-cyan-700 text-white border-cyan-700',
    hoverClass: 'hover:bg-cyan-50/80 hover:border-cyan-200',
    swatchClass: 'bg-cyan-700',
  },
  {
    key: 'amber',
    hex: '#CA8A04',
    softBgClass: 'bg-amber-50',
    iconColorClass: 'text-amber-700',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-500',
    hoverClass: 'hover:bg-amber-50/80 hover:border-amber-200',
    swatchClass: 'bg-amber-500',
  },
  {
    key: 'orange',
    hex: '#EA580C',
    softBgClass: 'bg-orange-50',
    iconColorClass: 'text-orange-700',
    activeClass: 'bg-orange-500 text-white border-orange-500',
    hoverClass: 'hover:bg-orange-50/80 hover:border-orange-200',
    swatchClass: 'bg-orange-500',
  },
  {
    key: 'ochre',
    hex: '#B45309',
    softBgClass: 'bg-yellow-50',
    iconColorClass: 'text-amber-800',
    activeClass: 'bg-amber-700 text-white border-amber-700',
    hoverClass: 'hover:bg-yellow-50/80 hover:border-amber-200',
    swatchClass: 'bg-amber-700',
  },
  {
    key: 'indigo',
    hex: '#4F46E5',
    softBgClass: 'bg-indigo-50',
    iconColorClass: 'text-indigo-700',
    activeClass: 'bg-indigo-600 text-white border-indigo-600',
    hoverClass: 'hover:bg-indigo-50/80 hover:border-indigo-200',
    swatchClass: 'bg-indigo-600',
  },
];

export const CUSTOM_ICON_CHOICES: Exclude<CategoryIconName, 'LayoutGrid'>[] = [
  'Heart',
  'Home',
  'Car',
  'Utensils',
  'Scissors',
  'ShoppingBag',
  'Hammer',
  'BookOpen',
  'Calendar',
  'Star',
  'Shield',
  'MapPin',
  'Wrench',
  'Tag',
  'Store',
  'Briefcase',
  'Megaphone',
  'Newspaper',
  'Landmark',
  'Stethoscope',
  'GraduationCap',
  'Users',
  'HandHeart',
  'AlertTriangle',
];

export function getColorOption(key: CategoryColorKey): ColorPaletteOption {
  return COLOR_PALETTE.find((item) => item.key === key) ?? COLOR_PALETTE[0];
}

export const LEFT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'all',
    column: 'left',
    iconName: 'LayoutGrid',
    accentHex: '#475569',
    softBgClass: 'bg-slate-100',
    iconColorClass: 'text-slate-600',
    activeClass: 'bg-slate-700 text-white border-slate-700',
    hoverClass: 'hover:bg-slate-100 hover:border-slate-300',
    label: { fr: 'Tout (Général)', ar: 'الكل (عام)', en: 'All (General)' },
    hint: { fr: 'Tout le fil local', ar: 'كل الأخبار المحلية', en: 'Full local feed' },
  },
  {
    id: 'news',
    column: 'left',
    iconName: 'Newspaper',
    accentHex: '#059669',
    softBgClass: 'bg-emerald-50',
    iconColorClass: 'text-emerald-700',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
    hoverClass: 'hover:bg-emerald-50/80 hover:border-emerald-200',
    label: { fr: 'Actualités', ar: 'الأخبار', en: 'News' },
    hint: { fr: 'Vie du quartier', ar: 'أخبار الحي', en: 'Neighborhood updates' },
  },
  {
    id: 'reels',
    column: 'left',
    iconName: 'Film',
    accentHex: '#C026D3',
    softBgClass: 'bg-fuchsia-50',
    iconColorClass: 'text-fuchsia-700',
    activeClass: 'bg-fuchsia-600 text-white border-fuchsia-600',
    hoverClass: 'hover:bg-fuchsia-50/80 hover:border-fuchsia-200',
    label: { fr: 'Reel (Vidéos)', ar: 'Reel (الشرائط)', en: 'Reels (Videos)' },
    hint: { fr: 'Courtes vidéos & bandes locales', ar: 'فيديوهات وشرائط قصيرة', en: 'Short local video reels' },
  },
  {
    id: 'family',
    column: 'left',
    iconName: 'Users',
    accentHex: '#0D9488',
    softBgClass: 'bg-teal-50',
    iconColorClass: 'text-teal-700',
    activeClass: 'bg-teal-600 text-white border-teal-600',
    hoverClass: 'hover:bg-teal-50/80 hover:border-teal-200',
    label: { fr: 'Famille (Particulier)', ar: 'الأسرة (خواص)', en: 'Family (Private)' },
    hint: { fr: 'Enfants & sorties', ar: 'الأطفال والأنشطة', en: 'Kids & outings' },
  },
  {
    id: 'help',
    column: 'left',
    iconName: 'HandHeart',
    accentHex: '#0284C7',
    softBgClass: 'bg-sky-50',
    iconColorClass: 'text-sky-700',
    activeClass: 'bg-sky-600 text-white border-sky-600',
    hoverClass: 'hover:bg-sky-50/80 hover:border-sky-200',
    label: { fr: 'Entraide (Particulier)', ar: 'التضامن (خواص)', en: 'Mutual Aid (Private)' },
    hint: { fr: 'Coup de main voisin', ar: 'مساعدة بين الجيران', en: 'Neighbor support' },
  },
  {
    id: 'alerts',
    column: 'left',
    iconName: 'AlertTriangle',
    accentHex: '#E11D48',
    softBgClass: 'bg-red-50',
    iconColorClass: 'text-red-600',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    hoverClass: 'hover:bg-red-50/80 hover:border-red-200',
    label: { fr: 'Alertes (Particulier)', ar: 'التنبيهات (خواص)', en: 'Alerts (Private)' },
    hint: { fr: 'Travaux & urgences', ar: 'أشغال وطوارئ', en: 'Works & urgent notices' },
  },
  {
    id: 'incidents',
    column: 'left',
    iconName: 'Car',
    accentHex: '#DC2626',
    softBgClass: 'bg-red-50',
    iconColorClass: 'text-red-700',
    activeClass: 'bg-red-600 text-white border-red-600',
    hoverClass: 'hover:bg-red-50/80 hover:border-red-200',
    label: { fr: 'Faits divers (Particulier)', ar: 'حوادث المدينة (خواص)', en: 'City Incidents (Private)' },
    hint: { fr: 'Accidents & faits divers', ar: 'حوادث وأخبار محلية', en: 'Accidents & local events' },
  },
  {
    id: 'immobilier_civil',
    column: 'left',
    iconName: 'Home',
    accentHex: '#0284C7',
    softBgClass: 'bg-sky-50',
    iconColorClass: 'text-sky-700',
    activeClass: 'bg-sky-600 text-white border-sky-600',
    hoverClass: 'hover:bg-sky-50/80 hover:border-sky-200',
    label: { fr: 'Immobilier (Particuliers)', ar: 'عقار (خواص)', en: 'Real Estate (Private)' },
    hint: { fr: 'Location & vente entre particuliers', ar: 'كراء وبيع بين الخواص', en: 'Private rentals & sales' },
  },
  {
    id: 'classifieds_civil',
    column: 'left',
    iconName: 'Megaphone',
    accentHex: '#059669',
    softBgClass: 'bg-emerald-50',
    iconColorClass: 'text-emerald-700',
    activeClass: 'bg-emerald-600 text-white border-emerald-600',
    hoverClass: 'hover:bg-emerald-50/80 hover:border-emerald-200',
    label: { fr: 'Annonces (Particuliers)', ar: 'إعلانات (خواص)', en: 'Classifieds (Private)' },
    hint: { fr: 'Ventes & échanges entre voisins', ar: 'بيع وشراء بين الخواص', en: 'Private buy & sell' },
  },
  {
    id: 'custom_jobs_civil',
    column: 'left',
    iconName: 'Briefcase',
    accentHex: '#2563EB',
    softBgClass: 'bg-blue-50',
    iconColorClass: 'text-blue-700',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    hoverClass: 'hover:bg-blue-50/80 hover:border-blue-200',
    label: {
      fr: 'Cherche travail (Particulier)',
      ar: 'البحث عن عمل (بارتيكلي)',
      en: 'Job Search (Private)',
    },
    hint: {
      fr: 'Demandes d’emploi & petits travaux',
      ar: 'طلبات عمل وخدمات يومية بين الخواص',
      en: 'Job seekers & daily tasks',
    },
  },
];

export const BROWSE_ONLY_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'promos',
    column: 'left',
    iconName: 'Tag',
    accentHex: '#CA8A04',
    softBgClass: 'bg-amber-50',
    iconColorClass: 'text-amber-700',
    activeClass: 'bg-amber-500 text-slate-950 border-amber-500',
    hoverClass: 'hover:bg-amber-50/80 hover:border-amber-200',
    label: { fr: 'Catalogue Pro', ar: 'كتالوج برو', en: 'Catalog Pro' },
    hint: { fr: 'Leclerc, Auchan, Lidl...', ar: 'عروض المتاجر الكبرى', en: 'Local supermarket deals' },
  },
];

export const RIGHT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'admin',
    column: 'right',
    iconName: 'Landmark',
    accentHex: '#2563EB',
    softBgClass: 'bg-blue-50',
    iconColorClass: 'text-blue-700',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    hoverClass: 'hover:bg-blue-50/80 hover:border-blue-200',
    label: { fr: 'Publication administrative', ar: 'منشور إداري', en: 'Administrative Post' },
    hint: { fr: 'Toutes administrations & services', ar: 'نشر كل الإدارات والمصالح', en: 'All administrations & offices' },
  },
  {
    id: 'schools',
    column: 'right',
    iconName: 'GraduationCap',
    accentHex: '#7C3AED',
    softBgClass: 'bg-violet-50',
    iconColorClass: 'text-violet-700',
    activeClass: 'bg-violet-600 text-white border-violet-600',
    hoverClass: 'hover:bg-violet-50/80 hover:border-violet-200',
    label: { fr: 'École Adm', ar: 'مدرسة (إدارة)', en: 'School Adm' },
    hint: { fr: 'Scolarité & réunions', ar: 'التعليم والأنشطة', en: 'Education & notices' },
  },
  {
    id: 'health',
    column: 'right',
    iconName: 'Stethoscope',
    accentHex: '#BE123C',
    softBgClass: 'bg-rose-50',
    iconColorClass: 'text-rose-700',
    activeClass: 'bg-rose-700 text-white border-rose-700',
    hoverClass: 'hover:bg-rose-50/60 hover:border-rose-200',
    label: {
      fr: 'Médecin / Pharma Garde Adm',
      ar: 'طبيب / صيدلية الحراسة (إدارة)',
      en: 'Doctor / Pharmacy Duty Adm',
    },
    hint: {
      fr: 'Gardes médicales & pharmacies de garde',
      ar: 'أطباء الحراسة وصيدليات المداومة',
      en: 'On-call doctors & duty pharmacies',
    },
  },
  {
    id: 'artisans',
    column: 'right',
    iconName: 'Wrench',
    accentHex: '#0E7490',
    softBgClass: 'bg-cyan-50',
    iconColorClass: 'text-cyan-800',
    activeClass: 'bg-cyan-700 text-white border-cyan-700',
    hoverClass: 'hover:bg-cyan-50/80 hover:border-cyan-200',
    label: { fr: 'Artisan Pro', ar: 'حرفي برو', en: 'Artisan Pro' },
    hint: { fr: 'Cordonnier, électricien...', ar: 'إسكافي، كهربائي...', en: 'Electrician, plumber...' },
  },
  {
    id: 'shops',
    column: 'right',
    iconName: 'Store',
    accentHex: '#EA580C',
    softBgClass: 'bg-orange-50',
    iconColorClass: 'text-orange-700',
    activeClass: 'bg-orange-500 text-white border-orange-500',
    hoverClass: 'hover:bg-orange-50/80 hover:border-orange-200',
    label: { fr: 'Commerce Pro', ar: 'تجارة برو', en: 'Commerce Pro' },
    hint: { fr: 'Boutiques & marchés', ar: 'محلات وأسواق', en: 'Stores & markets' },
  },
  {
    id: 'custom_sante_pro',
    column: 'right',
    iconName: 'HeartPulse',
    accentHex: '#E11D48',
    softBgClass: 'bg-rose-50',
    iconColorClass: 'text-rose-700',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    hoverClass: 'hover:bg-rose-50/80 hover:border-rose-200',
    label: { fr: 'Santé Pro', ar: 'صحة برو', en: 'Health Pro' },
    hint: { fr: 'Cliniques, soins & bien-être', ar: 'عيادات وتمريض وخدمات صحية', en: 'Clinics, care & wellness' },
  },
  {
    id: 'custom_transport_pro',
    column: 'right',
    iconName: 'Bus',
    accentHex: '#0D9488',
    softBgClass: 'bg-teal-50',
    iconColorClass: 'text-teal-700',
    activeClass: 'bg-teal-600 text-white border-teal-600',
    hoverClass: 'hover:bg-teal-50/80 hover:border-teal-200',
    label: { fr: 'Transport Pro', ar: 'نقل برو', en: 'Transport Pro' },
    hint: { fr: 'Taxis, VTC, livraison & bus', ar: 'سيارات أجرة وتوصيل ونقل', en: 'Taxis, delivery & buses' },
  },
  {
    id: 'immobilier_pro',
    column: 'right',
    iconName: 'Building2',
    accentHex: '#1D4ED8',
    softBgClass: 'bg-blue-50',
    iconColorClass: 'text-blue-700',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    hoverClass: 'hover:bg-blue-50/80 hover:border-blue-200',
    label: { fr: 'Agences Immobilières (Pro)', ar: 'وكالات عقارية (مهني)', en: 'Real Estate Agencies (Pro)' },
    hint: { fr: 'Annonces pros & promoteurs', ar: 'إعلانات الوكالات والمنعشين', en: 'Agency & developer listings' },
  },
  {
    id: 'classifieds',
    column: 'right',
    iconName: 'Megaphone',
    accentHex: '#4F46E5',
    softBgClass: 'bg-indigo-50',
    iconColorClass: 'text-indigo-700',
    activeClass: 'bg-indigo-600 text-white border-indigo-600',
    hoverClass: 'hover:bg-indigo-50/80 hover:border-indigo-200',
    label: { fr: 'Annonce Pro', ar: 'إعلان برو', en: 'Annonce Pro' },
    hint: { fr: 'Ventes & locations pro', ar: 'بيع وكراء مهني', en: 'Pro sales & rentals' },
  },
];

export function mapCustomCategoryToDefinition(doc: CustomCategoryDoc): CategoryDefinition {
  const color = getColorOption(doc.colorKey);
  return {
    id: doc.id as PostCategoryId,
    column: doc.column,
    iconName: doc.iconName,
    accentHex: color.hex,
    softBgClass: color.softBgClass,
    iconColorClass: color.iconColorClass,
    activeClass: color.activeClass,
    hoverClass: color.hoverClass,
    label: { fr: doc.label, ar: doc.label, en: doc.label },
    hint: { fr: 'Rubrique personnalisée', ar: 'فئة مخصصة', en: 'Custom category' },
    isCustom: true,
    authorId: doc.authorId,
  };
}

export const LEGACY_DOCTOR_CATEGORY: CategoryDefinition = {
  id: 'doctor',
  column: 'right',
  iconName: 'Stethoscope',
  accentHex: '#0284C7',
  softBgClass: 'bg-sky-50',
  iconColorClass: 'text-sky-700',
  activeClass: 'bg-sky-600 text-white border-sky-600',
  hoverClass: 'hover:bg-sky-50/80 hover:border-sky-200',
  label: { fr: 'Médecin Garde Adm', ar: 'طبيب الحراسة (إدارة)', en: 'Doctor Duty Adm' },
  hint: { fr: 'Médecins de garde & permanences', ar: 'أطباء الحراسة والمستعجلات', en: 'On-call doctors & emergency' },
};

export const BUILT_IN_CATEGORIES: CategoryDefinition[] = [
  ...LEFT_CATEGORIES,
  ...RIGHT_CATEGORIES,
  ...BROWSE_ONLY_CATEGORIES,
  LEGACY_DOCTOR_CATEGORY,
];

const UNIFIED_ORDER: FilterCategoryId[] = [
  'all',
  'news',
  'reels',
  // 1. Administration
  'admin',
  'schools',
  'health',
  // 2. Particuliers
  'family',
  'help',
  'alerts',
  'incidents',
  'immobilier_civil',
  'classifieds_civil',
  'custom_jobs_civil',
  // 3. Pro
  'artisans',
  'shops',
  'custom_sante_pro',
  'custom_transport_pro',
  'immobilier_pro',
  'classifieds',
  'promos',
];

export const UNIFIED_CATEGORIES: CategoryDefinition[] = UNIFIED_ORDER.map(
  (id) => BUILT_IN_CATEGORIES.find((cat) => cat.id === id)!
).filter(Boolean);

export function getCategoryMetaFromList(
  id: FilterCategoryId | PostCategoryId,
  allCategories: CategoryDefinition[]
): CategoryDefinition {
  return allCategories.find((item) => item.id === id) ?? LEFT_CATEGORIES[0];
}

export function isProPostItem(
  post: {
    category: FilterCategoryId | PostCategoryId;
    isOfficialVerified?: boolean;
    siret?: string;
  },
  allCategories: CategoryDefinition[]
): boolean {
  if (post.isOfficialVerified || Boolean(post.siret)) return true;
  if (
    post.category === 'admin' ||
    post.category === 'health' ||
    post.category === 'doctor' ||
    post.category === 'schools' ||
    post.category === 'artisans' ||
    post.category === 'shops' ||
    post.category === 'custom_sante_pro' ||
    post.category === 'custom_transport_pro' ||
    post.category === 'immobilier_pro' ||
    post.category === 'classifieds'
  ) {
    return true;
  }
  const meta = allCategories.find((item) => item.id === post.category);
  return Boolean(meta?.isCustom && meta.column === 'right');
}
