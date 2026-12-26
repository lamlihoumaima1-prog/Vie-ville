import type { Timestamp } from 'firebase/firestore';

export type Language = 'fr' | 'ar' | 'en';

export type EntryMode = 'civil' | 'pro';

export type OfficialRole = 'mairie' | 'school' | 'pharmacy' | 'doctor';
export type HealthSubRole = 'pharmacy' | 'doctor';

export interface VerifiedRoles {
  mairie: boolean;
  school: boolean;
  pharmacy: boolean;
  doctor: boolean;
  agencyName: string;
  adminCountry?: string;
  adminRegion?: string;
}

export type BuiltInCategoryId =
  | 'news'
  | 'reels'
  | 'admin'
  | 'health'
  | 'doctor'
  | 'schools'
  | 'family'
  | 'help'
  | 'alerts'
  | 'artisans'
  | 'promos'
  | 'shops'
  | 'jobs'
  | 'classifieds'
  | 'classifieds_civil'
  | 'incidents'
  | 'immobilier_civil'
  | 'immobilier_pro';

export type PostCategoryId = BuiltInCategoryId | `custom_${string}`;

export type FilterCategoryId = 'all' | PostCategoryId;

export type CategoryColumn = 'left' | 'right';

export type CategoryColorKey =
  | 'slate'
  | 'emerald'
  | 'blue'
  | 'rose'
  | 'mint'
  | 'violet'
  | 'teal'
  | 'sky'
  | 'coral'
  | 'cyan'
  | 'amber'
  | 'orange'
  | 'ochre'
  | 'indigo';

export type CategoryIconName =
  | 'LayoutGrid'
  | 'Newspaper'
  | 'Landmark'
  | 'Stethoscope'
  | 'GraduationCap'
  | 'Users'
  | 'HandHeart'
  | 'AlertTriangle'
  | 'Wrench'
  | 'Tag'
  | 'Store'
  | 'Briefcase'
  | 'Megaphone'
  | 'Heart'
  | 'Car'
  | 'Home'
  | 'Utensils'
  | 'Scissors'
  | 'Calendar'
  | 'Star'
  | 'Shield'
  | 'MapPin'
  | 'BookOpen'
  | 'ShoppingBag'
  | 'Hammer'
  | 'Building2'
  | 'HeartPulse'
  | 'BedDouble'
  | 'Plane'
  | 'Bus'
  | 'Film';

export interface CategoryDefinition {
  id: FilterCategoryId;
  column: CategoryColumn;
  iconName: CategoryIconName;
  accentHex: string;
  softBgClass: string;
  iconColorClass: string;
  activeClass: string;
  hoverClass: string;
  label: Record<Language, string>;
  hint: Record<Language, string>;
  isCustom?: boolean;
  authorId?: string;
}

export interface CustomCategoryDoc {
  id: string;
  authorId: string;
  isPublic: boolean;
  column: CategoryColumn;
  label: string;
  colorKey: CategoryColorKey;
  iconName: Exclude<CategoryIconName, 'LayoutGrid'>;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LocationSelection {
  country: string;
  region: string;
  city: string;
  neighborhood: string;
  street?: string;
  postalCode?: string;
}

export const ALL_NEIGHBORHOODS_VALUE = '__ALL__';
export const ALL_REGIONS_VALUE = '__ALL_REGIONS__';
export const ALL_CITIES_VALUE = '__ALL_CITIES__';

export type PostDomain =
  | 'work'
  | 'sale'
  | 'commerce'
  | 'housing'
  | 'health'
  | 'admin'
  | 'help'
  | 'travel';

export const CIVIL_POST_DOMAINS: Array<{
  id: PostDomain;
  label: Record<Language, string>;
}> = [
  { id: 'housing', label: { ar: 'سكن (خواص)', fr: 'Logement (Particulier)', en: 'Housing (Private)' } },
  { id: 'sale', label: { ar: 'بيع وشراء (خواص)', fr: 'Vente & Objets (Particulier)', en: 'Sale & Items (Private)' } },
  { id: 'help', label: { ar: 'تضامن ومساعدة', fr: 'Entraide & Aide', en: 'Mutual Aid & Help' } },
  { id: 'work', label: { ar: 'عمل وخدمات', fr: 'Travail & Services', en: 'Work & Services' } },
];

export const PRO_POST_DOMAINS: Array<{
  id: PostDomain;
  label: Record<Language, string>;
}> = [
  { id: 'commerce', label: { ar: 'تجارة برو', fr: 'Commerce Pro', en: 'Commerce Pro' } },
  { id: 'admin', label: { ar: 'إدارة رسمية', fr: 'Administration Pro', en: 'Administration Pro' } },
  { id: 'travel', label: { ar: 'سفر ونقل برو', fr: 'Voyage & Transport Pro', en: 'Travel & Transport Pro' } },
  { id: 'housing', label: { ar: 'عقار برو', fr: 'Immobilier Pro', en: 'Real Estate Pro' } },
];

export const POST_DOMAIN_OPTIONS = [...CIVIL_POST_DOMAINS, ...PRO_POST_DOMAINS];

export type PostReactionType = 'like' | 'love' | 'sad' | 'scared';

export interface PostReactionCounts {
  like: number;
  love: number;
  sad: number;
  scared: number;
}

export type ContactMethod = '' | 'call' | 'whatsapp' | 'sms' | 'both';

export interface PostInquiry {
  id: string;
  postId: string;
  postTitle: string;
  contactCode: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  senderContact: string;
  preferredChannel: 'phone' | 'sms' | 'whatsapp' | 'email' | 'app';
  message: string;
  replyToInquiryId?: string;
  read: boolean;
  createdAt: Timestamp | null;
}

export interface LocalPost {
  id: string;
  authorId: string;
  authorName: string;
  contactPhone: string;
  contactEmail?: string;
  contactMethod?: ContactMethod;
  contactChannels?: string;
  contactCode?: string;
  isPublic: boolean;
  category: PostCategoryId;
  title: string;
  description: string;
  country: string;
  region: string;
  city: string;
  neighborhood: string;
  address: string;
  priceOrPromo: string;
  sourceLabel: string;
  siret: string;
  officialAgency: string;
  isOfficialVerified: boolean;
  imageUrl: string;
  videoUrl?: string;
  taggedEntity: string;
  postDomain?: PostDomain | '';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  repeatCount?: number;
  duplicatePosts?: LocalPost[];
}

export interface PostDraftPayload {
  authorId: string;
  authorName: string;
  contactPhone: string;
  contactEmail?: string;
  contactMethod?: ContactMethod;
  contactChannels?: string;
  contactCode?: string;
  isPublic: true;
  category: PostCategoryId;
  title: string;
  description: string;
  country: string;
  region: string;
  city: string;
  neighborhood: string;
  address: string;
  priceOrPromo: string;
  sourceLabel: string;
  siret: string;
  officialAgency: string;
  isOfficialVerified: boolean;
  imageUrl: string;
  videoUrl?: string;
  taggedEntity: string;
  postDomain?: PostDomain | '';
}

export interface UserProfileData {
  uid: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  email: string;
  postalAddress: string;
  simCardNumber?: string;
  phoneVerifyCode?: string;
  netLineCode?: string;
  deviceVerified?: boolean;
  deviceSerial?: string;
  networkId?: string;
  geoVerified?: boolean;
  pairedPhoneSerial?: string;
  preferredLang: Language;
  country: string;
  region: string;
  city: string;
  neighborhood: string;
}

export type ReportReason =
  | 'illegal_violence'
  | 'fraud_siret'
  | 'minor_protection'
  | 'other_violation';

export interface PostReport {
  id: string;
  reporterId: string;
  postId: string;
  postTitle: string;
  authorId: string;
  reason: ReportReason;
  details: string;
  createdAt: Timestamp | null;
}

export const FIELD_LIMITS = {
  uidMax: 128,
  nameMin: 2,
  nameMax: 80,
  firstNameMin: 1,
  firstNameMax: 40,
  lastNameMin: 1,
  lastNameMax: 40,
  phoneMin: 6,
  phoneMax: 24,
  emailMax: 120,
  postalAddressMin: 3,
  postalAddressMax: 140,
  simCardMin: 6,
  simCardMax: 30,
  phoneVerifyCodeMin: 4,
  phoneVerifyCodeMax: 16,
  netLineCodeMin: 4,
  netLineCodeMax: 30,
  categoryLabelMin: 2,
  categoryLabelMax: 40,
  titleMin: 3,
  titleMax: 120,
  descriptionMin: 5,
  descriptionMax: 1200,
  countryMin: 2,
  countryMax: 60,
  regionMin: 1,
  regionMax: 80,
  cityMin: 1,
  cityMax: 80,
  neighborhoodMin: 1,
  neighborhoodMax: 80,
  addressMax: 140,
  priceOrPromoMax: 60,
  sourceLabelMax: 80,
  siretMax: 30,
  officialAgencyMax: 80,
  imageUrlMax: 160000,
  videoUrlMax: 500,
  taggedEntityMax: 80,
  reportDetailsMax: 500,
  reminderTextMax: 240,
  reminderDateTimeMax: 32,
} as const;

export const PHONE_REGEX = /^[0-9+\s().-]{6,24}$/;
export const OPTIONAL_PHONE_REGEX = /^$|^[0-9+\s().-]{6,24}$/;
export const SIRET_FRANCE_REGEX = /^[0-9]{14}$/;
export const REGISTRY_GLOBAL_REGEX = /^[A-Za-z0-9\-\s]{6,30}$/;

export function normalizeSiret(value: string, country: string): string {
  const trimmed = value.trim();
  if (country === 'France') {
    return trimmed.replace(/\s+/g, '');
  }
  return trimmed;
}

export function formatSiretDisplay(value: string): string {
  const digits = value.replace(/\s+/g, '');
  if (/^[0-9]{14}$/.test(digits)) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9, 14)}`;
  }
  return value;
}

export interface UserReminder {
  id: string;
  uid: string;
  text: string;
  dateTime: string;
  completed: boolean;
  createdAtMs: number;
  notifyBeforeMinutes?: number;
}
