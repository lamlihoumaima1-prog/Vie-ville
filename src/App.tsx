import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Briefcase, Film, Mail, Sparkles, Users, X } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ALL_CITIES_VALUE,
  ALL_NEIGHBORHOODS_VALUE,
  FIELD_LIMITS,
  PHONE_REGEX,
  POST_DOMAIN_OPTIONS,
  type CategoryColorKey,
  type CategoryColumn,
  type CategoryDefinition,
  type CategoryIconName,
  type ContactMethod,
  type CustomCategoryDoc,
  type EntryMode,
  type FilterCategoryId,
  type Language,
  type LocalPost,
  type LocationSelection,
  type PostCategoryId,
  type PostDomain,
  type PostDraftPayload,
  type PostInquiry,
  type ReportReason,
  type UserProfileData,
  type UserReminder,
  type VerifiedRoles,
} from './types';
import {
  LEFT_CATEGORIES,
  RIGHT_CATEGORIES,
  UNIFIED_CATEGORIES,
  getCategoryMetaFromList,
  mapCustomCategoryToDefinition,
} from './data/categories';
import { DEFAULT_LOCATION } from './data/locations';
import { TRANSLATIONS } from './data/i18n';
import {
  STORAGE_DISPLAY_LANG_KEY,
  getDisplayLanguageOption,
  getTranslationsForDisplayLang,
  loadSavedDisplayLang,
  type DisplayLanguage,
} from './data/extraLanguages';
import { buildSamplePosts } from './data/sampleSeeds';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { LocationBar } from './components/LocationBar';
import { CategorySidebar } from './components/CategorySidebar';
import { AddCategoryModal } from './components/AddCategoryModal';
import { AuthProfileCard } from './components/AuthProfileCard';
import { PostComposer } from './components/PostComposer';
import { PostFeedCard } from './components/PostFeedCard';
import { ReportPostModal } from './components/ReportPostModal';
import { RemindersModal, speakReminderText } from './components/RemindersModal';
import { AppointmentAlarmModal } from './components/AppointmentAlarmModal';
import {
  formatAlertNotificationBody,
  playAppointmentAlarm,
  sendAppointmentNotification,
  stopAppointmentAlarm,
  vibratePhone,
} from './utils/appointmentAlarm';
import { CityAdminsModal } from './components/CityAdminsModal';
import { EmergencyModal } from './components/EmergencyModal';
import { HelpNumbersModal } from './components/HelpNumbersModal';
import {
  UtilityRatesModal,
  loadSavedProviders,
  type SavedProvidersMap,
  type UtilitySection,
} from './components/UtilityRatesModal';
import { QuickContactModal } from './components/QuickContactModal';
import { StoresCatalogPanel } from './components/StoresCatalogPanel';
import { ReelsStripAndPlayer } from './components/ReelsStripAndPlayer';
import { ScrollArrows } from './components/ScrollArrows';
import { matchStoresByQuery } from './data/storeCatalogs';
import { ServicesDrawer } from './components/ServicesDrawer';
import {
  MyAddressesModal,
  loadCustomAddresses,
  type CustomAddressEntry,
} from './components/MyAddressesModal';
import { ContactPostModal, type SendInquiryPayload } from './components/ContactPostModal';
import { InboxModal } from './components/InboxModal';
import { deduplicateAndGroupPosts } from './utils/postDeduplication';
import {
  isAllowedRealVideoUrl,
  isBlockedSocialVideoUrl,
  parseReelMedia,
} from './utils/reelMedia';
import { VisitorAuthGate } from './components/VisitorAuthGate';
import { SmartGuardGate } from './components/SmartGuardGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  GUARD_FORCE_RELOCK_EVENT,
  OPEN_PROFILE_EVENT,
  clearSessionUnlockProof,
  isAnyProtectionEnabled,
  loadGuardConfig,
  loadLocalAccountProfile,
  loadStep2Done,
  saveStep2Done,
} from './utils/smartGuardPin';

const STORAGE_LANG_KEY = 'amigo_local_lang';
const STORAGE_LOC_KEY = 'amigo_local_location';
const STORAGE_MODE_KEY = 'amigo_100s_entry_mode';
const STORAGE_DRAFT_NAME_KEY = 'amigo_100s_draft_name';
const STORAGE_DRAFT_PHONE_KEY = 'amigo_100s_draft_phone';
const STORAGE_DRAFT_POSTAL_KEY = 'amigo_100s_draft_postal';
const STORAGE_DRAFT_RES_COUNTRY_KEY = 'amigo_100s_draft_res_country';
const STORAGE_DRAFT_RES_REGION_KEY = 'amigo_100s_draft_res_region';
const STORAGE_DRAFT_RES_CITY_KEY = 'amigo_100s_draft_res_city';
const ALL_REGIONS_CONST = '__ALL_REGIONS__';

const CIVIL_PUBLISH_CATEGORY_IDS = new Set([
  'news',
  'reels',
  'family',
  'help',
  'alerts',
  'incidents',
  'immobilier_civil',
  'classifieds_civil',
  'custom_jobs_civil',
]);

const PRO_CATEGORY_IDS = new Set([
  'admin',
  'health',
  'doctor',
  'schools',
  'reels',
  'artisans',
  'shops',
  'custom_sante_pro',
  'custom_transport_pro',
  'immobilier_pro',
  'classifieds',
]);

function loadSavedMode(): EntryMode {
  try {
    const raw = localStorage.getItem(STORAGE_MODE_KEY);
    if (raw === 'pro' || raw === 'civil') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'civil';
}

function loadSavedLang(): Language {
  try {
    const raw = localStorage.getItem(STORAGE_LANG_KEY);
    if (raw === 'fr' || raw === 'ar' || raw === 'en') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'fr';
}

function loadSavedLocation(): LocationSelection {
  try {
    const raw = localStorage.getItem(STORAGE_LOC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocationSelection>;
      if (parsed.country && parsed.city) {
        return {
          country: parsed.country,
          region: parsed.region || parsed.country,
          city: parsed.city,
          neighborhood: parsed.neighborhood || ALL_NEIGHBORHOODS_VALUE,
          street: parsed.street || '',
          postalCode: parsed.postalCode || '',
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_LOCATION;
}

function loadDraftValue(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

const CIVIL_DAILY_POST_LIMIT = 2;

interface GuardAccountSnapshot {
  lang: Language;
  isSignedIn: boolean;
  fullName: string;
  phone: string;
  email: string;
  postalAddress: string;
  postalCode?: string;
  userCountry?: string;
  userRegion?: string;
  userCity?: string;
}

function AmigoLocalApp({
  onGuardAccountChange,
}: {
  onGuardAccountChange?: (account: GuardAccountSnapshot) => void;
}) {
  const [lang, setLang] = useState<Language>(loadSavedLang);
  const [displayLang, setDisplayLang] = useState<DisplayLanguage>(() =>
    loadSavedDisplayLang(loadSavedLang())
  );
  const [location, setLocation] = useState<LocationSelection>(loadSavedLocation);
  const [selectedCategory, setSelectedCategory] = useState<FilterCategoryId>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [reminders, setReminders] = useState<UserReminder[]>([]);
  const [remindersModalOpen, setRemindersModalOpen] = useState(false);
  const [activeAlarmReminder, setActiveAlarmReminder] = useState<UserReminder | null>(null);
  const [cityAdminsModalOpen, setCityAdminsModalOpen] = useState(false);
  const [helpNumbersModalOpen, setHelpNumbersModalOpen] = useState(false);
  const [utilityRatesModalOpen, setUtilityRatesModalOpen] = useState(false);
  const [utilityRatesSection, setUtilityRatesSection] = useState<UtilitySection>('all');
  const [savedProviders, setSavedProviders] = useState<SavedProvidersMap>(loadSavedProviders);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [quickContactOpen, setQuickContactOpen] = useState(false);
  const [servicesDrawerOpen, setServicesDrawerOpen] = useState(false);
  const [myAddressesOpen, setMyAddressesOpen] = useState(false);
  const [customAddresses, setCustomAddresses] = useState<CustomAddressEntry[]>(loadCustomAddresses);
  const [contactRelayPost, setContactRelayPost] = useState<LocalPost | null>(null);
  const [inboxModalOpen, setInboxModalOpen] = useState(false);
  const [receivedInquiries, setReceivedInquiries] = useState<PostInquiry[]>([]);
  const [sentInquiries, setSentInquiries] = useState<PostInquiry[]>([]);
  const [reminderDraftText, setReminderDraftText] = useState('');
  const notifiedRemindersRef = useRef<Set<string>>(new Set());
  const [scopeAllCities, setScopeAllCities] = useState(false);
  const [entryMode, setEntryMode] = useState<EntryMode>(loadSavedMode);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<LocalPost | null>(null);
  const [addModalColumn, setAddModalColumn] = useState<CategoryColumn | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [locationDrawerOpen, setLocationDrawerOpen] = useState(false);
  const [pageMode, setPageMode] = useState<'browse' | 'publish'>('browse');
  const [sidebarCategoriesOpen, setSidebarCategoriesOpen] = useState(false);
  const [publishRoleChosen, setPublishRoleChosen] = useState<EntryMode | null>(null);
  const [videoRolePromptOpen, setVideoRolePromptOpen] = useState(false);
  const [healthGardeFilter, setHealthGardeFilter] = useState<'all' | 'doctor' | 'pharmacy'>('all');

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [step2Done, setStep2Done] = useState(false);
  const [profile, setProfile] = useState<UserProfileData | null>(null);

  useEffect(() => {
    if (!onGuardAccountChange) return;
    onGuardAccountChange({
      lang,
      isSignedIn: Boolean(authUser && step2Done),
      fullName: profile?.fullName || authUser?.displayName || '',
      phone: profile?.phone || '',
      email: profile?.email || authUser?.email || '',
      postalAddress: profile?.postalAddress || '',
      postalCode: location.postalCode || '',
      userCountry: profile?.country || '',
      userRegion:
        profile?.region && profile.region !== ALL_REGIONS_CONST ? profile.region : '',
      userCity:
        profile?.city && profile.city !== ALL_CITIES_VALUE ? profile.city : '',
    });
  }, [
    onGuardAccountChange,
    lang,
    authUser,
    step2Done,
    profile?.fullName,
    profile?.phone,
    profile?.email,
    profile?.postalAddress,
    profile?.country,
    profile?.region,
    profile?.city,
    location.postalCode,
  ]);

  useEffect(() => {
    const handleOpenProfile = () => {
      setAccountModalOpen(true);
    };
    window.addEventListener(OPEN_PROFILE_EVENT, handleOpenProfile);
    return () => window.removeEventListener(OPEN_PROFILE_EVENT, handleOpenProfile);
  }, []);
  const [isOfficialAdmin, setIsOfficialAdmin] = useState(false);
  const [civilPostsUsedToday, setCivilPostsUsedToday] = useState(0);
  const [officialAgencyDefault, setOfficialAgencyDefault] = useState('');
  const [verifiedRoles, setVerifiedRoles] = useState<VerifiedRoles>({
    mairie: false,
    school: false,
    pharmacy: false,
    doctor: false,
    agencyName: '',
  });

  const [draftName, setDraftName] = useState<string>(() => loadDraftValue(STORAGE_DRAFT_NAME_KEY));
  const [draftPhone, setDraftPhone] = useState<string>(() => loadDraftValue(STORAGE_DRAFT_PHONE_KEY));
  const [draftPostalAddress, setDraftPostalAddress] = useState<string>(() =>
    loadDraftValue(STORAGE_DRAFT_POSTAL_KEY)
  );
  const [draftCountry, setDraftCountry] = useState<string>(() =>
    loadDraftValue(STORAGE_DRAFT_RES_COUNTRY_KEY) || DEFAULT_LOCATION.country
  );
  const [draftRegion, setDraftRegion] = useState<string>(() =>
    loadDraftValue(STORAGE_DRAFT_RES_REGION_KEY) || DEFAULT_LOCATION.region
  );
  const [draftCity, setDraftCity] = useState<string>(() =>
    loadDraftValue(STORAGE_DRAFT_RES_CITY_KEY) || DEFAULT_LOCATION.city
  );
  const [reportingPost, setReportingPost] = useState<LocalPost | null>(null);
  const draftNameRef = useRef(draftName);
  const draftPhoneRef = useRef(draftPhone);
  const draftPostalRef = useRef(draftPostalAddress);
  const draftCountryRef = useRef(draftCountry);
  const draftRegionRef = useRef(draftRegion);
  const draftCityRef = useRef(draftCity);
  draftNameRef.current = draftName;
  draftPhoneRef.current = draftPhone;
  draftPostalRef.current = draftPostalAddress;
  draftCountryRef.current = draftCountry;
  draftRegionRef.current = draftRegion;
  draftCityRef.current = draftCity;

  const [posts, setPosts] = useState<LocalPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [customCategories, setCustomCategories] = useState<CustomCategoryDoc[]>([]);

  const [seedingSamples, setSeedingSamples] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const t = useMemo(() => getTranslationsForDisplayLang(displayLang), [displayLang]);

  const handleChangeDisplayLang = (code: DisplayLanguage) => {
    const opt = getDisplayLanguageOption(code);
    setDisplayLang(code);
    setLang(opt.baseLang);
    try {
      localStorage.setItem(STORAGE_DISPLAY_LANG_KEY, code);
    } catch {
      // Ignore storage errors
    }
  };

  // Sync document dir & lang for all 10 supported display languages
  useEffect(() => {
    const opt = getDisplayLanguageOption(displayLang);
    document.documentElement.lang = opt.code;
    document.documentElement.dir = opt.dir;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
      localStorage.setItem(STORAGE_DISPLAY_LANG_KEY, displayLang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, displayLang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOC_KEY, JSON.stringify(location));
    } catch {
      // Ignore storage errors
    }
  }, [location]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MODE_KEY, entryMode);
    } catch {
      // Ignore storage errors
    }
  }, [entryMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFT_NAME_KEY, draftName);
    } catch {
      // Ignore storage errors
    }
  }, [draftName]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFT_PHONE_KEY, draftPhone);
    } catch {
      // Ignore storage errors
    }
  }, [draftPhone]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFT_POSTAL_KEY, draftPostalAddress);
    } catch {
      // Ignore storage errors
    }
  }, [draftPostalAddress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFT_RES_COUNTRY_KEY, draftCountry);
      localStorage.setItem(STORAGE_DRAFT_RES_REGION_KEY, draftRegion);
      localStorage.setItem(STORAGE_DRAFT_RES_CITY_KEY, draftCity);
    } catch {
      // Ignore storage errors
    }
  }, [draftCountry, draftRegion, draftCity]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
  };

  // Helper to persist profile cleanly in Firestore
  const writeUserProfile = async (
    user: FirebaseUser,
    fullName: string,
    phone: string,
    postalAddress: string,
    resCountry: string,
    resRegion: string,
    resCity: string,
    securityData?: {
      firstName?: string;
      lastName?: string;
      simCardNumber?: string;
      phoneVerifyCode?: string;
      netLineCode?: string;
      deviceVerified?: boolean;
      deviceSerial?: string;
      networkId?: string;
      geoVerified?: boolean;
      pairedPhoneSerial?: string;
    }
  ) => {
    if (!user.email) return;
    const uid = user.uid;
    const pubRef = doc(db, 'users', uid);
    const privRef = doc(db, 'users', uid, 'private', 'profile');

    const safeCountry = resCountry.trim() || DEFAULT_LOCATION.country;
    const safeRegion =
      resRegion.trim() && resRegion !== ALL_REGIONS_CONST
        ? resRegion.trim()
        : safeCountry;
    const safeCity =
      resCity.trim() && resCity !== ALL_CITIES_VALUE ? resCity.trim() : safeRegion;

    const [pubSnap, privSnap] = await Promise.all([getDoc(pubRef), getDoc(privRef)]);
    const batch = writeBatch(db);

    if (pubSnap.exists()) {
      batch.update(pubRef, {
        displayName: fullName,
        country: safeCountry,
        region: safeRegion,
        city: safeCity,
        neighborhood: ALL_NEIGHBORHOODS_VALUE,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(pubRef, {
        uid,
        displayName: fullName,
        country: safeCountry,
        region: safeRegion,
        city: safeCity,
        neighborhood: ALL_NEIGHBORHOODS_VALUE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const secPayload: Record<string, unknown> = {};
    if (securityData?.firstName) secPayload.firstName = securityData.firstName.slice(0, 40);
    if (securityData?.lastName) secPayload.lastName = securityData.lastName.slice(0, 40);
    if (securityData?.simCardNumber) secPayload.simCardNumber = securityData.simCardNumber.slice(0, 30);
    if (securityData?.phoneVerifyCode) secPayload.phoneVerifyCode = securityData.phoneVerifyCode.slice(0, 16);
    if (securityData?.netLineCode) secPayload.netLineCode = securityData.netLineCode.slice(0, 30);
    if (typeof securityData?.deviceVerified === 'boolean') secPayload.deviceVerified = securityData.deviceVerified;
    if (securityData?.deviceSerial) secPayload.deviceSerial = securityData.deviceSerial.slice(0, 64);
    if (securityData?.networkId) secPayload.networkId = securityData.networkId.slice(0, 64);
    if (typeof securityData?.geoVerified === 'boolean') secPayload.geoVerified = securityData.geoVerified;
    if (securityData?.pairedPhoneSerial) secPayload.pairedPhoneSerial = securityData.pairedPhoneSerial.slice(0, 64);

    if (privSnap.exists()) {
      batch.update(privRef, {
        fullName,
        phone,
        email: user.email,
        postalAddress,
        preferredLang: lang,
        ...secPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(privRef, {
        uid,
        fullName,
        phone,
        email: user.email,
        postalAddress,
        preferredLang: lang,
        ...secPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    setProfile((prev) => ({
      uid,
      fullName,
      phone,
      email: user.email ?? '',
      postalAddress,
      preferredLang: lang,
      country: safeCountry,
      region: safeRegion,
      city: safeCity,
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      firstName: securityData?.firstName ?? prev?.firstName,
      lastName: securityData?.lastName ?? prev?.lastName,
      simCardNumber: securityData?.simCardNumber ?? prev?.simCardNumber,
      phoneVerifyCode: securityData?.phoneVerifyCode ?? prev?.phoneVerifyCode,
      netLineCode: securityData?.netLineCode ?? prev?.netLineCode,
      deviceVerified: securityData?.deviceVerified ?? prev?.deviceVerified,
      deviceSerial: securityData?.deviceSerial ?? prev?.deviceSerial,
      networkId: securityData?.networkId ?? prev?.networkId,
      geoVerified: securityData?.geoVerified ?? prev?.geoVerified,
      pairedPhoneSerial: securityData?.pairedPhoneSerial ?? prev?.pairedPhoneSerial,
    }));
    setDraftName(fullName);
    setDraftPhone(phone);
    setDraftPostalAddress(postalAddress);
    setDraftCountry(safeCountry);
    setDraftRegion(safeRegion);
    setDraftCity(safeCity);
  };

  // Auth listener + load owner-only private profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const privSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'profile'));
          const pubSnap = await getDoc(doc(db, 'users', user.uid));

          // Check verified institutional roles (matching firestore.rules exactly)
          const roles: VerifiedRoles = {
            mairie: false,
            school: false,
            pharmacy: false,
            doctor: false,
            agencyName: '',
            adminCountry: '',
            adminRegion: '',
          };
          let isOwnerSuperAdmin = false;
          let hasAllowlistAdminDoc = false;
          if (user.emailVerified) {
            const email = (user.email ?? '').trim();
            if (email === 'elbyadi@hotmail.com') {
              isOwnerSuperAdmin = true;
              roles.mairie = true;
              roles.school = true;
              roles.pharmacy = true;
              roles.doctor = true;
              roles.agencyName = 'Mairie / Administration';
            }
            if (
              /^.+@(mairie-[a-z0-9-]+\.fr|[a-z0-9-]+\.gouv\.fr|[a-z0-9-]+\.gov(\.[a-z]{2})?|[a-z0-9-]+\.gov\.ma)$/i.test(
                email
              )
            ) {
              roles.mairie = true;
              if (!roles.agencyName) roles.agencyName = 'Mairie / Administration';
            }
            if (
              /^.+@(ac-[a-z0-9-]+\.fr|education\.gouv\.fr|education\.gov\.ma|ecole-[a-z0-9-]+\.fr|[a-z0-9-]+\.edu(\.[a-z]{2})?)$/i.test(
                email
              )
            ) {
              roles.school = true;
            }
            if (/^.+@(ordre\.pharmacien\.fr|pharmacien\.fr|pharmacie-[a-z0-9-]+\.fr)$/i.test(email)) {
              roles.pharmacy = true;
            }
            if (/^.+@(ordre-medecins\.fr|medecin\.fr|docteur-[a-z0-9-]+\.fr|cabinet-[a-z0-9-]+\.fr)$/i.test(email)) {
              roles.doctor = true;
            }
            try {
              const adminSnap = await getDoc(doc(db, 'officialAdmins', user.uid));
              if (adminSnap.exists()) {
                hasAllowlistAdminDoc = true;
                const data = adminSnap.data();
                const assignedRole = String(data.role ?? 'mairie');
                if (assignedRole === 'all') {
                  roles.mairie = true;
                  roles.school = true;
                  roles.pharmacy = true;
                  roles.doctor = true;
                } else if (assignedRole === 'mairie') {
                  roles.mairie = true;
                } else if (assignedRole === 'school') {
                  roles.school = true;
                } else if (assignedRole === 'pharmacy') {
                  roles.pharmacy = true;
                } else if (assignedRole === 'doctor') {
                  roles.doctor = true;
                }
                if (data.agencyName) {
                  roles.agencyName = String(data.agencyName);
                }
                roles.adminCountry = String(data.country ?? '');
                roles.adminRegion = String(data.region ?? '');
              }
            } catch {
              // No officialAdmins doc or read denied
            }
          }

          let resolvedStep2Done = loadStep2Done(user.uid);
          const localAccount = loadLocalAccountProfile(user.uid);

          if (privSnap.exists()) {
            const priv = privSnap.data();
            const pub = pubSnap.exists() ? pubSnap.data() : {};
            const loadedName = String(priv.fullName ?? localAccount?.fullName ?? user.displayName ?? '');
            const loadedPhone = String(priv.phone ?? localAccount?.phone ?? '');
            const loadedPostal = String(priv.postalAddress ?? draftPostalRef.current ?? '');
            const loadedCountry = String(pub.country ?? DEFAULT_LOCATION.country);
            const loadedRegion = String(pub.region ?? DEFAULT_LOCATION.region);
            const loadedCity = String(pub.city ?? DEFAULT_LOCATION.city);
            if (loadedName.trim().length > 0 && loadedPhone.replace(/\D/g, '').length >= 4) {
              resolvedStep2Done = true;
              saveStep2Done(user.uid, {
                fullName: loadedName.trim(),
                phone: loadedPhone.trim(),
                email: String(priv.email ?? user.email ?? ''),
                completedAt: localAccount?.completedAt ?? Date.now(),
              });
            }
            if (!isOwnerSuperAdmin && !hasAllowlistAdminDoc && roles.mairie) {
              roles.adminCountry = loadedCountry;
              roles.adminRegion = loadedRegion;
            }
            setProfile({
              uid: user.uid,
              fullName: loadedName,
              phone: loadedPhone,
              email: String(priv.email ?? user.email ?? ''),
              postalAddress: String(priv.postalAddress ?? ''),
              preferredLang:
                priv.preferredLang === 'ar' || priv.preferredLang === 'en' ? priv.preferredLang : 'fr',
              country: loadedCountry,
              region: loadedRegion,
              city: loadedCity,
              neighborhood: String(pub.neighborhood ?? ALL_NEIGHBORHOODS_VALUE),
              firstName: priv.firstName ? String(priv.firstName) : undefined,
              lastName: priv.lastName ? String(priv.lastName) : undefined,
              simCardNumber: priv.simCardNumber ? String(priv.simCardNumber) : undefined,
              phoneVerifyCode: priv.phoneVerifyCode ? String(priv.phoneVerifyCode) : undefined,
              netLineCode: priv.netLineCode ? String(priv.netLineCode) : undefined,
              deviceVerified: typeof priv.deviceVerified === 'boolean' ? priv.deviceVerified : undefined,
              deviceSerial: priv.deviceSerial ? String(priv.deviceSerial) : undefined,
              networkId: priv.networkId ? String(priv.networkId) : undefined,
              geoVerified: typeof priv.geoVerified === 'boolean' ? priv.geoVerified : undefined,
              pairedPhoneSerial: priv.pairedPhoneSerial ? String(priv.pairedPhoneSerial) : undefined,
            });
            setDraftName(loadedName);
            setDraftPhone(loadedPhone);
            setDraftPostalAddress(loadedPostal);
            setDraftCountry(loadedCountry);
            setDraftRegion(loadedRegion);
            setDraftCity(loadedCity);
          } else {
            const candidateName = (
              localAccount?.fullName ||
              draftNameRef.current ||
              user.displayName ||
              ''
            ).trim();
            const candidatePhone = (localAccount?.phone || draftPhoneRef.current || '').trim();
            const candidatePostal = draftPostalRef.current.trim();
            const candidateCountry = draftCountryRef.current.trim() || DEFAULT_LOCATION.country;
            const candidateRegion = draftRegionRef.current.trim() || DEFAULT_LOCATION.region;
            const candidateCity = draftCityRef.current.trim() || DEFAULT_LOCATION.city;
            if (!isOwnerSuperAdmin && !hasAllowlistAdminDoc && roles.mairie) {
              roles.adminCountry = candidateCountry;
              roles.adminRegion = candidateRegion;
            }
            if (
              user.email &&
              candidateName.length >= FIELD_LIMITS.nameMin &&
              candidateName.length <= FIELD_LIMITS.nameMax &&
              PHONE_REGEX.test(candidatePhone) &&
              candidatePostal.length >= FIELD_LIMITS.postalAddressMin &&
              candidatePostal.length <= FIELD_LIMITS.postalAddressMax &&
              candidateRegion !== ALL_REGIONS_CONST &&
              candidateCity !== ALL_CITIES_VALUE
            ) {
              // Automatically persist pre-filled fields upon Google Sign-In
              await writeUserProfile(
                user,
                candidateName,
                candidatePhone,
                candidatePostal,
                candidateCountry,
                candidateRegion,
                candidateCity
              );
              resolvedStep2Done = true;
              saveStep2Done(user.uid, {
                fullName: candidateName,
                phone: candidatePhone,
                email: user.email,
                completedAt: localAccount?.completedAt ?? Date.now(),
              });
            } else {
              const fallbackName = candidateName || user.displayName || '';
              setProfile({
                uid: user.uid,
                fullName: fallbackName,
                phone: candidatePhone,
                email: user.email ?? '',
                postalAddress: candidatePostal,
                preferredLang: lang,
                country: candidateCountry,
                region: candidateRegion,
                city: candidateCity,
                neighborhood: ALL_NEIGHBORHOODS_VALUE,
              });
              setDraftName(fallbackName);
              setDraftPhone(candidatePhone);
              setDraftPostalAddress(candidatePostal);
            }
          }
          setStep2Done(resolvedStep2Done);
          setVerifiedRoles(roles);
          setIsOfficialAdmin(roles.mairie);
          setOfficialAgencyDefault(roles.agencyName);
          try {
            const quotaSnap = await getDoc(
              doc(db, 'users', user.uid, 'dailyQuotas', getUtcDateKey())
            );
            setCivilPostsUsedToday(
              quotaSnap.exists() ? Number(quotaSnap.data().civilPostCount ?? 0) : 0
            );
          } catch {
            setCivilPostsUsedToday(0);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}/private/profile`);
        }
      } else {
        setStep2Done(false);
        setProfile(null);
        setIsOfficialAdmin(false);
        setOfficialAgencyDefault('');
        setCivilPostsUsedToday(0);
        setDraftName('');
        setDraftPhone('');
        setDraftPostalAddress('');
        try {
          localStorage.removeItem(STORAGE_DRAFT_NAME_KEY);
          localStorage.removeItem(STORAGE_DRAFT_PHONE_KEY);
          localStorage.removeItem(STORAGE_DRAFT_POSTAL_KEY);
          localStorage.removeItem(STORAGE_DRAFT_RES_COUNTRY_KEY);
          localStorage.removeItem(STORAGE_DRAFT_RES_REGION_KEY);
          localStorage.removeItem(STORAGE_DRAFT_RES_CITY_KEY);
        } catch {
          // ignore
        }
        setVerifiedRoles({
          mairie: false,
          school: false,
          pharmacy: false,
          doctor: false,
          agencyName: '',
        });
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Live owner-only reminders listener (bounded to 50 items)
  useEffect(() => {
    if (!authUser) {
      setReminders([]);
      notifiedRemindersRef.current.clear();
      return;
    }
    const q = query(collection(db, 'users', authUser.uid, 'reminders'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: UserReminder[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          const createdAtMs =
            created && typeof created.toMillis === 'function' ? created.toMillis() : Date.now();
          return {
            id: d.id,
            uid: String(data.uid ?? authUser.uid),
            text: String(data.text ?? ''),
            dateTime: String(data.dateTime ?? ''),
            completed: Boolean(data.completed),
            notifyBeforeMinutes: typeof data.notifyBeforeMinutes === 'number' ? Number(data.notifyBeforeMinutes) : 0,
            createdAtMs,
          };
        });
        setReminders(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${authUser.uid}/reminders`);
      }
    );
    return () => unsubscribe();
  }, [authUser]);

  // Subscribe to private contact relay inquiries (received & sent)
  useEffect(() => {
    if (!authUser) {
      setReceivedInquiries([]);
      setSentInquiries([]);
      return;
    }
    const mapInquiryDoc = (d: { id: string; data: () => Record<string, unknown> }): PostInquiry => {
      const data = d.data();
      return {
        id: d.id,
        postId: String(data.postId ?? ''),
        postTitle: String(data.postTitle ?? ''),
        contactCode: String(data.contactCode ?? ''),
        recipientId: String(data.recipientId ?? ''),
        senderId: String(data.senderId ?? ''),
        senderName: String(data.senderName ?? ''),
        senderContact: String(data.senderContact ?? ''),
        preferredChannel: (data.preferredChannel ?? 'app') as PostInquiry['preferredChannel'],
        message: String(data.message ?? ''),
        read: Boolean(data.read),
        createdAt: (data.createdAt as PostInquiry['createdAt']) ?? null,
      };
    };

    const recQ = query(
      collection(db, 'inquiries'),
      where('recipientId', '==', authUser.uid),
      limit(60)
    );
    const sentQ = query(
      collection(db, 'inquiries'),
      where('senderId', '==', authUser.uid),
      limit(60)
    );

    const unsubRec = onSnapshot(
      recQ,
      (snap) => {
        const items = snap.docs.map(mapInquiryDoc);
        items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setReceivedInquiries(items);
      },
      (err) => {
        console.warn('Received inquiries listener warning:', err);
      }
    );
    const unsubSent = onSnapshot(
      sentQ,
      (snap) => {
        const items = snap.docs.map(mapInquiryDoc);
        items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setSentInquiries(items);
      },
      (err) => {
        console.warn('Sent inquiries listener warning:', err);
      }
    );
    return () => {
      unsubRec();
      unsubSent();
    };
  }, [authUser]);

  // In-app due reminder alert (ringing alarm + vibration + system notification + voice readout)
  useEffect(() => {
    if (reminders.length === 0) return;
    const checkDue = () => {
      const now = Date.now();
      for (const item of reminders) {
        if (item.completed || !item.dateTime) continue;
        const advanceMin = item.notifyBeforeMinutes ?? 0;
        const dueMs = new Date(item.dateTime).getTime();
        if (Number.isNaN(dueMs)) continue;
        const triggerMs = dueMs - advanceMin * 60 * 1000;
        const alertKey = `${item.id}_${triggerMs}`;

        if (notifiedRemindersRef.current.has(alertKey)) continue;

        // Trigger alarm when now is within the trigger window (up to 24 hours after trigger time)
        if (triggerMs <= now && now - triggerMs < 24 * 60 * 60 * 1000) {
          notifiedRemindersRef.current.add(alertKey);

          // 1. Play ringing alarm chime
          playAppointmentAlarm();

          // 2. Vibrate phone
          vibratePhone();

          // 3. Send system notification banner to phone/browser
          const notifBody = formatAlertNotificationBody(item, lang);
          sendAppointmentNotification(
            lang === 'ar' ? '⏰ تذكير بموعدك القادم' : '⏰ Rappel de rendez-vous',
            notifBody,
            item.id
          );

          // 4. Voice announcement readout
          speakReminderText(notifBody, lang);

          // 5. In-app toast banner
          showToast('ok', `${t.remindersDuePrefix} ${notifBody}`);

          // 6. Show interactive in-app ringing alarm modal with Stop & Snooze buttons
          setActiveAlarmReminder(item);
        }
      }
    };
    checkDue();
    const timer = window.setInterval(checkDue, 10000);
    return () => window.clearInterval(timer);
  }, [reminders, lang, t.remindersDuePrefix]);

  // Subscribe to public local posts (bounded, no composite index needed)
  useEffect(() => {
    if (!authReady) return;
    const postsPath = 'posts';
    const q = query(collection(db, postsPath), where('isPublic', '==', true), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: LocalPost[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? ''),
            contactPhone: String(data.contactPhone ?? ''),
            contactEmail: String(data.contactEmail ?? ''),
            contactMethod: (data.contactMethod ? String(data.contactMethod) : '') as ContactMethod,
            contactChannels: String(data.contactChannels ?? ''),
            contactCode: String(data.contactCode ?? ''),
            isPublic: Boolean(data.isPublic),
            category: data.category as PostCategoryId,
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            country: String(data.country ?? ''),
            region: String(data.region ?? ''),
            city: String(data.city ?? ''),
            neighborhood: String(data.neighborhood ?? ''),
            address: String(data.address ?? ''),
            priceOrPromo: String(data.priceOrPromo ?? ''),
            sourceLabel: String(data.sourceLabel ?? ''),
            siret: String(data.siret ?? ''),
            officialAgency: String(data.officialAgency ?? ''),
            isOfficialVerified: Boolean(data.isOfficialVerified),
            imageUrl: String(data.imageUrl ?? ''),
            videoUrl: String(data.videoUrl ?? ''),
            taggedEntity: String(data.taggedEntity ?? ''),
            postDomain: (data.postDomain ? String(data.postDomain) : '') as PostDomain | '',
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis() ?? Date.now();
          const tb = b.createdAt?.toMillis() ?? Date.now();
          return tb - ta;
        });
        setPosts(list);
        setPostsLoading(false);
      },
      (error) => {
        setPostsLoading(false);
        handleFirestoreError(error, OperationType.LIST, postsPath);
      }
    );
    return unsubscribe;
  }, [authReady]);

  // Subscribe to persistent custom categories
  useEffect(() => {
    if (!authReady) return;
    const catPath = 'customCategories';
    const q = query(collection(db, catPath), where('isPublic', '==', true), limit(60));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: CustomCategoryDoc[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorId: String(data.authorId ?? ''),
            isPublic: Boolean(data.isPublic),
            column: data.column === 'right' ? 'right' : 'left',
            label: String(data.label ?? ''),
            colorKey: data.colorKey as CategoryColorKey,
            iconName: data.iconName as Exclude<CategoryIconName, 'LayoutGrid'>,
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
        setCustomCategories(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, catPath);
      }
    );
    return unsubscribe;
  }, [authReady]);

  // Merge built-in + custom categories:
  // - Browse mode shows ALL categories (All, Admin, Civile, Pro, Custom) in the left column.
  // - Publish mode asks Civile or Pro: Civile opens left column, Pro opens right column.
  const activeRole: EntryMode = pageMode === 'publish' ? (publishRoleChosen ?? entryMode) : entryMode;

  const {
    allCategories,
    leftCategories,
    rightCategories,
    postCategories,
    publishCategoryIdSet,
    activeModeCategoryIds,
  } = useMemo(() => {
    const customDefs = customCategories.map(mapCustomCategoryToDefinition);
    const customLeft = customDefs.filter((c) => c.column === 'left');
    const customRight = customDefs.filter((c) => c.column === 'right');

    const reelsCat = LEFT_CATEGORIES.find((c) => c.id === 'reels');
    const left = [...LEFT_CATEGORIES, ...customLeft];
    const right = [
      LEFT_CATEGORIES[0],
      ...(reelsCat ? [reelsCat] : []),
      ...RIGHT_CATEGORIES,
      ...customRight,
    ];
    const all = [...UNIFIED_CATEGORIES, ...customDefs];

    const forComposer = all.filter((cat) => {
      if (cat.id === 'all') return false;
      if (activeRole === 'civil') {
        if (cat.isCustom) return cat.column === 'left';
        return CIVIL_PUBLISH_CATEGORY_IDS.has(cat.id);
      }
      if (cat.isCustom) return cat.column === 'right';
      return PRO_CATEGORY_IDS.has(cat.id);
    });

    const activeList = pageMode === 'browse' ? all : activeRole === 'civil' ? left : right;
    const activeModeCategoryIds = new Set<string>(
      activeList.filter((c) => c.id !== 'all').map((c) => c.id)
    );
    const pubIdSet = new Set<string>(forComposer.map((c) => c.id));
    return {
      allCategories: all,
      leftCategories: left,
      rightCategories: right,
      postCategories: forComposer,
      publishCategoryIdSet: pubIdSet,
      activeModeCategoryIds,
    };
  }, [customCategories, activeRole, pageMode]);

  // Posts matching location scope AND active entry mode (used for sidebar counters)
  const locationScopedPosts = useMemo(() => {
    const countryLower = location.country.trim().toLowerCase();
    const cityLower = location.city.trim().toLowerCase();
    const hoodLower = location.neighborhood.trim().toLowerCase();
    const streetLower = (location.street ?? '').trim().toLowerCase();
    const postalLower = (location.postalCode ?? '').trim().toLowerCase();
    return posts.filter((post) => {
      if (!activeModeCategoryIds.has(post.category) && !(post.category === 'doctor' && activeModeCategoryIds.has('health'))) return false;
      if (!scopeAllCities) {
        if (post.country.trim().toLowerCase() !== countryLower) return false;
        if (
          location.city &&
          location.city !== ALL_CITIES_VALUE &&
          post.city.trim().toLowerCase() !== cityLower
        ) {
          return false;
        }
        if (
          location.neighborhood !== ALL_NEIGHBORHOODS_VALUE &&
          post.neighborhood.trim().toLowerCase() !== hoodLower &&
          post.neighborhood.trim().toLowerCase() !== t.allNeighborhoods.toLowerCase()
        ) {
          return false;
        }
        if (streetLower) {
          const addrText = `${post.address} ${post.neighborhood} ${post.title} ${post.description}`.toLowerCase();
          if (!addrText.includes(streetLower)) return false;
        }
        if (postalLower && (!location.city || location.city === ALL_CITIES_VALUE)) {
          const postalText = `${post.address} ${post.neighborhood} ${post.city} ${post.title} ${post.description}`.toLowerCase();
          if (!postalText.includes(postalLower)) return false;
        }
      }
      return true;
    });
  }, [posts, activeModeCategoryIds, scopeAllCities, location.country, location.city, location.neighborhood, location.street, location.postalCode, t.allNeighborhoods]);

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const post of locationScopedPosts) {
      counts[post.category] = (counts[post.category] ?? 0) + 1;
    }
    if (counts['doctor']) {
      counts['health'] = (counts['health'] ?? 0) + counts['doctor'];
    }
    return counts;
  }, [locationScopedPosts]);

  const cityRealVideos = useMemo(() => {
    const cityLower = location.city.trim().toLowerCase();
    const countryLower = location.country.trim().toLowerCase();
    return locationScopedPosts.filter((post) => {
      if (!post.videoUrl?.trim() || !parseReelMedia(post.videoUrl)) return false;
      if (post.country.trim().toLowerCase() !== countryLower) return false;
      if (
        location.city &&
        location.city !== ALL_CITIES_VALUE &&
        post.city.trim().toLowerCase() !== cityLower
      ) {
        return false;
      }
      return true;
    });
  }, [locationScopedPosts, location.country, location.city]);

  const videoPostsCount = cityRealVideos.length;

  // Filtered and deduplicated feed (groups duplicate reports and attaches repeatCount)
  const visiblePosts = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    const cityLower = location.city.trim().toLowerCase();
    const filtered = locationScopedPosts.filter((post) => {
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'health') {
          if (post.category !== 'health' && post.category !== 'doctor') return false;
          if (healthGardeFilter !== 'all') {
            const isDoc =
              post.category === 'doctor' ||
              post.taggedEntity === 'doctor' ||
              /^(Dr\b|Docteur|طبيب|Doctor|Médecin)/i.test(post.officialAgency || post.sourceLabel || post.title);
            if (healthGardeFilter === 'doctor' && !isDoc) return false;
            if (healthGardeFilter === 'pharmacy' && isDoc) return false;
          }
        } else if (selectedCategory === 'reels') {
          if (!post.videoUrl?.trim() || !parseReelMedia(post.videoUrl)) return false;
          if (
            location.city &&
            location.city !== ALL_CITIES_VALUE &&
            post.city.trim().toLowerCase() !== cityLower
          ) {
            return false;
          }
        } else if (post.category !== selectedCategory) {
          return false;
        }
      }
      if (!needle) return true;
      const meta = getCategoryMetaFromList(post.category, allCategories);
      const domainLabel = post.postDomain
        ? POST_DOMAIN_OPTIONS.find((d) => d.id === post.postDomain)?.label[lang] ?? ''
        : '';
      const haystack = [
        post.title,
        post.description,
        post.authorName,
        post.officialAgency,
        post.sourceLabel,
        post.address,
        post.neighborhood,
        post.city,
        post.priceOrPromo,
        post.taggedEntity,
        domainLabel,
        meta.label[lang],
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
    return deduplicateAndGroupPosts(filtered);
  }, [locationScopedPosts, selectedCategory, healthGardeFilter, searchTerm, allCategories, lang]);

  const matchingSearchStores = useMemo(
    () => matchStoresByQuery(searchTerm, location.country),
    [searchTerm, location.country]
  );

  const isProfileComplete = Boolean(
    authUser &&
      profile &&
      profile.fullName.trim().length >= FIELD_LIMITS.nameMin &&
      profile.phone.trim().length >= FIELD_LIMITS.phoneMin &&
      profile.postalAddress.trim().length >= FIELD_LIMITS.postalAddressMin &&
      profile.country.trim().length >= 2 &&
      profile.region.trim().length >= 1 &&
      profile.region !== ALL_REGIONS_CONST &&
      profile.city.trim().length >= 1 &&
      profile.city !== ALL_CITIES_VALUE
  );

  const checkCanPublishAtLocation = (targetCountry: string, targetRegion: string, targetCity: string) => {
    const cleanCity = targetCity.trim();
    const cleanRegion = targetRegion.trim();
    const cleanCountry = targetCountry.trim();
    if (!cleanCity || cleanCity === ALL_CITIES_VALUE || !cleanRegion || cleanRegion === ALL_REGIONS_CONST) {
      return { isResident: false, isRegionAdmin: false, allowed: false };
    }
    const isResident = Boolean(
      profile &&
        profile.city !== ALL_CITIES_VALUE &&
        profile.country.trim().toLowerCase() === cleanCountry.toLowerCase() &&
        profile.city.trim().toLowerCase() === cleanCity.toLowerCase()
    );
    const isOwnerAdminEmail = Boolean(
      authUser?.emailVerified && authUser.email === 'elbyadi@hotmail.com'
    );
    const isRegionAdmin =
      isOwnerAdminEmail ||
      (verifiedRoles.mairie &&
        (!verifiedRoles.adminCountry ||
          verifiedRoles.adminCountry.trim().toLowerCase() === cleanCountry.toLowerCase()) &&
        (!verifiedRoles.adminRegion ||
          verifiedRoles.adminRegion === ALL_REGIONS_CONST ||
          verifiedRoles.adminRegion.trim().toLowerCase() === cleanRegion.toLowerCase()));
    return {
      isResident,
      isRegionAdmin,
      allowed: isResident || isRegionAdmin,
    };
  };

  const targetPublishCountry = editingPost?.country ?? location.country;
  const targetPublishRegion = editingPost?.region ?? location.region;
  const targetPublishCity = editingPost?.city ?? location.city;
  const publishLocationAccess = checkCanPublishAtLocation(
    targetPublishCountry,
    targetPublishRegion,
    targetPublishCity
  );

  // Handlers
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      if (isAnyProtectionEnabled(loadGuardConfig())) {
        clearSessionUnlockProof();
        window.dispatchEvent(new CustomEvent(GUARD_FORCE_RELOCK_EVENT));
      }
    } catch {
      showToast('err', t.errAuthPopup);
    }
  };

  const handleSignOut = async () => {
    try {
      clearSessionUnlockProof();
      window.dispatchEvent(new CustomEvent(GUARD_FORCE_RELOCK_EVENT));
      setStep2Done(false);
      setAccountModalOpen(false);
      await firebaseSignOut(auth);
      setComposerOpen(false);
      setEditingPost(null);
    } catch {
      showToast('err', t.errGeneric);
    }
  };

  const handleCompleteStep2 = async (fullName: string, phone: string) => {
    if (!authUser) return;
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const email = authUser.email ?? '';
    saveStep2Done(authUser.uid, {
      fullName: trimmedName,
      phone: trimmedPhone,
      email,
      completedAt: Date.now(),
    });
    setDraftName(trimmedName);
    setDraftPhone(trimmedPhone);
    const candidatePostal = draftPostalRef.current.trim() || profile?.postalAddress || '';
    const candidateCountry = draftCountryRef.current.trim() || profile?.country || DEFAULT_LOCATION.country;
    const candidateRegion = draftRegionRef.current.trim() || profile?.region || DEFAULT_LOCATION.region;
    const candidateCity = draftCityRef.current.trim() || profile?.city || DEFAULT_LOCATION.city;
    setProfile((prev) => ({
      uid: authUser.uid,
      fullName: trimmedName,
      phone: trimmedPhone,
      email,
      postalAddress: prev?.postalAddress ?? candidatePostal,
      preferredLang: prev?.preferredLang ?? lang,
      country: prev?.country ?? candidateCountry,
      region: prev?.region ?? candidateRegion,
      city: prev?.city ?? candidateCity,
      neighborhood: prev?.neighborhood ?? ALL_NEIGHBORHOODS_VALUE,
      firstName: prev?.firstName,
      lastName: prev?.lastName,
      simCardNumber: prev?.simCardNumber,
      phoneVerifyCode: prev?.phoneVerifyCode,
      netLineCode: prev?.netLineCode,
      deviceVerified: prev?.deviceVerified,
      deviceSerial: prev?.deviceSerial,
      networkId: prev?.networkId,
      geoVerified: prev?.geoVerified,
      pairedPhoneSerial: prev?.pairedPhoneSerial,
    }));
    // Sync to Firestore only when fields satisfy firestore.rules constraints
    if (
      email &&
      trimmedName.length >= FIELD_LIMITS.nameMin &&
      trimmedName.length <= FIELD_LIMITS.nameMax &&
      PHONE_REGEX.test(trimmedPhone) &&
      candidatePostal.length >= FIELD_LIMITS.postalAddressMin &&
      candidatePostal.length <= FIELD_LIMITS.postalAddressMax &&
      candidateRegion !== ALL_REGIONS_CONST &&
      candidateCity !== ALL_CITIES_VALUE
    ) {
      try {
        await writeUserProfile(
          authUser,
          trimmedName,
          trimmedPhone,
          candidatePostal,
          candidateCountry,
          candidateRegion,
          candidateCity
        );
      } catch {
        // Local profile already saved; avoid blocking onboarding if Firestore write fails
      }
    }
    if (isAnyProtectionEnabled(loadGuardConfig())) {
      clearSessionUnlockProof();
      window.dispatchEvent(new CustomEvent(GUARD_FORCE_RELOCK_EVENT));
    }
    setStep2Done(true);
  };

  const handleSaveProfile = async (
    fullName: string,
    phone: string,
    postalAddress: string,
    resCountry: string,
    resRegion: string,
    resCity: string,
    securityData?: {
      firstName?: string;
      lastName?: string;
      simCardNumber?: string;
      phoneVerifyCode?: string;
      netLineCode?: string;
      deviceVerified?: boolean;
      deviceSerial?: string;
      networkId?: string;
      geoVerified?: boolean;
      pairedPhoneSerial?: string;
    }
  ) => {
    if (!authUser) return;
    try {
      await writeUserProfile(
        authUser,
        fullName,
        phone,
        postalAddress,
        resCountry,
        resRegion,
        resCity,
        securityData
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${authUser.uid}/private/profile`);
    }
  };

  const handleCreateCustomCategory = async (payload: {
    column: CategoryColumn;
    label: string;
    colorKey: CategoryColorKey;
    iconName: Exclude<CategoryIconName, 'LayoutGrid'>;
  }) => {
    if (!authUser) return;
    const id = makeSafeId('custom');
    const path = `customCategories/${id}`;
    try {
      await setDoc(doc(db, 'customCategories', id), {
        authorId: authUser.uid,
        isPublic: true,
        column: payload.column,
        label: payload.label,
        colorKey: payload.colorKey,
        iconName: payload.iconName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedCategory(id as PostCategoryId);
      showToast('ok', t.customCategoryCreated);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleDeleteCustomCategory = async (id: string) => {
    const path = `customCategories/${id}`;
    try {
      await deleteDoc(doc(db, 'customCategories', id));
      if (selectedCategory === id) {
        setSelectedCategory('all');
      }
      showToast('ok', t.customCategoryDeleted);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handlePublishOrUpdatePost = async (payload: PostDraftPayload, editingId?: string) => {
    if (!authUser) return;
    const access = checkCanPublishAtLocation(payload.country, payload.region, payload.city);
    if (!access.allowed) {
      showToast(
        'err',
        t.publishResidentOnlyBody
          .replace('{city}', payload.city)
          .replace('{region}', payload.region)
          .replace('{residence}', profile?.city || '—')
      );
      return;
    }
    const trimmedVideoUrl = (payload.videoUrl ?? '').trim();
    const isVideoSubmission = payload.category === 'reels' || Boolean(trimmedVideoUrl);
    if (isVideoSubmission && !access.isResident) {
      showToast(
        'err',
        lang === 'ar'
          ? 'لا يجب نشر فيديوهات خارج نطاق مدينة سكنك.'
          : lang === 'en'
            ? 'Videos can only be published within your city of residence.'
            : 'Les vidéos ne peuvent pas être publiées hors de votre ville de résidence.'
      );
      return;
    }
    if (payload.category === 'reels' && !trimmedVideoUrl) {
      showToast('err', t.reelInvalidUrl);
      return;
    }
    if (trimmedVideoUrl && isBlockedSocialVideoUrl(trimmedVideoUrl)) {
      showToast(
        'err',
        lang === 'ar'
          ? 'ممنوع نسخ فيديوهات يوتيوب أو تيك توك. يُنشر فقط فيديو حقيقي للسكان أو التجار.'
          : lang === 'en'
            ? 'YouTube and TikTok video links are forbidden. Only real local videos are allowed.'
            : 'Les liens YouTube et TikTok sont interdits. Seules les vraies vidéos locales sont autorisées.'
      );
      return;
    }
    if (trimmedVideoUrl && !isAllowedRealVideoUrl(trimmedVideoUrl)) {
      showToast('err', t.reelInvalidUrl);
      return;
    }
    if (entryMode === 'civil' && !publishCategoryIdSet.has(payload.category)) {
      showToast('err', t.proOnlyNotice);
      return;
    }
    if (editingId) {
      const path = `posts/${editingId}`;
      try {
        await updateDoc(doc(db, 'posts', editingId), {
          authorName: payload.authorName,
          contactPhone: payload.contactPhone,
          contactEmail: payload.contactEmail ?? '',
          contactMethod: payload.contactMethod ?? '',
          contactChannels: payload.contactChannels ?? '',
          contactCode: payload.contactCode ?? '',
          category: payload.category,
          title: payload.title,
          description: payload.description,
          country: payload.country,
          region: payload.region,
          city: payload.city,
          neighborhood: payload.neighborhood,
          address: payload.address,
          priceOrPromo: payload.priceOrPromo,
          sourceLabel: payload.sourceLabel,
          siret: payload.siret,
          officialAgency: payload.officialAgency,
          isOfficialVerified: payload.isOfficialVerified,
          imageUrl: payload.imageUrl,
          videoUrl: payload.videoUrl ?? '',
          taggedEntity: payload.taggedEntity,
          postDomain: payload.postDomain ?? '',
          updatedAt: serverTimestamp(),
        });
        showToast('ok', t.postUpdated);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
        return;
      }
    } else {
      const postId = makeSafeId('post');
      const path = `posts/${postId}`;
      const isCivilSubmission =
        payload.siret.trim() === '' && !payload.isOfficialVerified;
      try {
        if (isCivilSubmission) {
          const todayKey = getUtcDateKey();
          const quotaRef = doc(db, 'users', authUser.uid, 'dailyQuotas', todayKey);
          const quotaSnap = await getDoc(quotaRef);
          const currentCount = quotaSnap.exists()
            ? Number(quotaSnap.data().civilPostCount ?? 0)
            : 0;
          setCivilPostsUsedToday(currentCount);
          if (currentCount >= CIVIL_DAILY_POST_LIMIT) {
            showToast('err', t.dailyQuotaReachedBody);
            return;
          }
          const batch = writeBatch(db);
          batch.set(doc(db, 'posts', postId), {
            ...payload,
            videoUrl: payload.videoUrl ?? '',
            postDomain: payload.postDomain ?? '',
            contactEmail: payload.contactEmail ?? '',
            contactMethod: payload.contactMethod ?? '',
            contactChannels: payload.contactChannels ?? '',
            contactCode: payload.contactCode ?? '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(quotaRef, {
            uid: authUser.uid,
            dateKey: todayKey,
            civilPostCount: currentCount + 1,
            lastPostId: postId,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setCivilPostsUsedToday(currentCount + 1);
        } else {
          await setDoc(doc(db, 'posts', postId), {
            ...payload,
            videoUrl: payload.videoUrl ?? '',
            postDomain: payload.postDomain ?? '',
            contactEmail: payload.contactEmail ?? '',
            contactMethod: payload.contactMethod ?? '',
            contactChannels: payload.contactChannels ?? '',
            contactCode: payload.contactCode ?? '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast('ok', t.postPublished);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
        return;
      }
    }

    setSelectedCategory(payload.category);
    setPageMode('browse');
    setComposerOpen(false);
    setEditingPost(null);
  };

  const handleDeletePost = async (postId: string) => {
    const path = `posts/${postId}`;
    try {
      await deleteDoc(doc(db, 'posts', postId));
      showToast('ok', t.postDeleted);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleSubmitReport = async (
    post: LocalPost,
    reason: ReportReason,
    details: string
  ) => {
    if (!authUser) {
      showToast('err', t.reportSignInRequired);
      return;
    }
    const reportId = makeSafeId('report');
    const path = `reports/${reportId}`;
    try {
      await setDoc(doc(db, 'reports', reportId), {
        reporterId: authUser.uid,
        postId: post.id,
        postTitle: post.title.slice(0, FIELD_LIMITS.titleMax),
        authorId: post.authorId,
        reason,
        details: details.slice(0, FIELD_LIMITS.reportDetailsMax),
        createdAt: serverTimestamp(),
      });
      showToast('ok', t.reportSubmitted);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const handleLoadSamples = async () => {
    if (!authUser || !profile || !isProfileComplete) return;
    setSeedingSamples(true);
    try {
      const samples = buildSamplePosts(
        authUser.uid,
        profile.fullName.trim(),
        profile.phone.trim(),
        isOfficialAdmin
      );
      const batch = writeBatch(db);
      for (const sample of samples) {
        const postId = makeSafeId('post');
        batch.set(doc(db, 'posts', postId), {
          ...sample,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setLocation(DEFAULT_LOCATION);
      setScopeAllCities(false);
      setSelectedCategory('all');
      showToast('ok', t.loadSampleDone);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'posts');
    } finally {
      setSeedingSamples(false);
    }
  };

  const activeCategoryMeta: CategoryDefinition =
    allCategories.find((c) => c.id === selectedCategory) ?? UNIFIED_CATEGORIES[0];

  const defaultComposerCategory: PostCategoryId =
    selectedCategory !== 'all' && publishCategoryIdSet.has(selectedCategory)
      ? selectedCategory
      : activeRole === 'civil'
        ? 'news'
        : 'artisans';

  const hasSelectedPublishCategory =
    selectedCategory !== 'all' && publishCategoryIdSet.has(selectedCategory);

  const handleSelectCategoryFromSidebar = (id: FilterCategoryId) => {
    setSelectedCategory(id);
    if (id !== 'health') {
      setHealthGardeFilter('all');
    }
    if (editingPost) return;
    if (pageMode === 'publish') {
      if (id === 'reels' && publishRoleChosen === null) {
        setPageMode('browse');
        setComposerOpen(false);
      } else if (id !== 'all' && publishCategoryIdSet.has(id)) {
        setComposerOpen(true);
      } else {
        setComposerOpen(false);
      }
    }
  };

  const handleGoHome = () => {
    setPageMode('browse');
    setSelectedCategory('all');
    setSearchTerm('');
    setEditingPost(null);
    setComposerOpen(false);
  };

  const handleOpenBrowseMode = () => {
    if (pageMode === 'browse' && sidebarCategoriesOpen) {
      setSidebarCategoriesOpen(false);
    } else {
      setPageMode('browse');
      setSidebarCategoriesOpen(true);
      setEditingPost(null);
      setComposerOpen(false);
    }
  };

  const handleOpenPublishMode = () => {
    if (pageMode === 'publish' && sidebarCategoriesOpen) {
      setSidebarCategoriesOpen(false);
    } else {
      setPageMode('publish');
      setSidebarCategoriesOpen(true);
      if (!publishRoleChosen) {
        setPublishRoleChosen(entryMode || 'civil');
      }
      setSelectedCategory('all');
      setEditingPost(null);
      setComposerOpen(false);
    }
  };

  const handleChoosePublishRole = (role: EntryMode) => {
    setVideoRolePromptOpen(false);
    setEntryMode(role);
    setPublishRoleChosen(role);
    setPageMode('publish');
    setSidebarCategoriesOpen(true);
    setSelectedCategory('all');
    setEditingPost(null);
    setComposerOpen(true);
  };

  const handleSelectPublishCategory = (role: EntryMode, category: FilterCategoryId) => {
    setEntryMode(role);
    setPublishRoleChosen(role);
    setPageMode('publish');
    setSelectedCategory(category);
    if (category !== 'health') {
      setHealthGardeFilter('all');
    }
    setEditingPost(null);
    setComposerOpen(true);
    setSidebarCategoriesOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReminders = (initialText?: string) => {
    if (initialText) {
      setReminderDraftText(initialText);
    } else {
      setReminderDraftText('');
    }
    setRemindersModalOpen(true);
  };

  const handleAddReminder = async (text: string, dateTime: string, notifyBeforeMinutes = 0) => {
    if (!authUser) return;
    const reminderId = makeSafeId('rem');
    const path = `users/${authUser.uid}/reminders/${reminderId}`;
    try {
      await setDoc(doc(db, 'users', authUser.uid, 'reminders', reminderId), {
        uid: authUser.uid,
        text: text.trim().slice(0, FIELD_LIMITS.reminderTextMax),
        dateTime: dateTime.slice(0, FIELD_LIMITS.reminderDateTimeMax),
        completed: false,
        notifyBeforeMinutes: Math.max(0, Math.min(10080, notifyBeforeMinutes)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReminderDraftText('');
      showToast('ok', t.remindersSavedToast);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  };

  const handleSnoozeReminder = (item: UserReminder, minutes = 5) => {
    stopAppointmentAlarm();
    setActiveAlarmReminder(null);
    showToast(
      'ok',
      lang === 'ar'
        ? `تم تأجيل المنبّه لمدة ${minutes} دقائق`
        : `Rappel reporté de ${minutes} minutes`
    );
    window.setTimeout(() => {
      playAppointmentAlarm();
      vibratePhone();
      const notifBody = formatAlertNotificationBody(item, lang);
      sendAppointmentNotification(
        lang === 'ar' ? '⏰ تذكير بموعدك القادم' : '⏰ Rappel de rendez-vous',
        notifBody,
        item.id
      );
      speakReminderText(notifBody, lang);
      setActiveAlarmReminder(item);
    }, minutes * 60 * 1000);
  };

  const handleToggleReminderDone = async (item: UserReminder) => {
    if (!authUser) return;
    const path = `users/${authUser.uid}/reminders/${item.id}`;
    try {
      await updateDoc(doc(db, 'users', authUser.uid, 'reminders', item.id), {
        completed: !item.completed,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteReminder = async (id: string) => {
    if (!authUser) return;
    const path = `users/${authUser.uid}/reminders/${id}`;
    try {
      await deleteDoc(doc(db, 'users', authUser.uid, 'reminders', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleChangePostsSearch = (value: string) => {
    setSearchTerm(value);
    setPageMode('browse');
  };

  const handleSubmitTopSearch = () => {
    setPageMode('browse');
  };

  const pendingRemindersCount = reminders.filter((r) => !r.completed).length;
  const unreadInquiriesCount = receivedInquiries.filter((r) => !r.read).length;

  const handleSendInquiry = async (payload: SendInquiryPayload): Promise<boolean> => {
    if (!authUser) return false;
    const inquiryId = makeSafeId('inq');
    const path = `inquiries/${inquiryId}`;
    try {
      await setDoc(doc(db, 'inquiries', inquiryId), {
        ...payload,
        senderId: authUser.uid,
        read: false,
        createdAt: serverTimestamp(),
      });
      showToast(
        'ok',
        lang === 'ar'
          ? `تم إرسال الرسالة بالكود ${payload.contactCode}`
          : lang === 'en'
            ? `Message sent (${payload.contactCode})`
            : `Message envoyé (${payload.contactCode})`
      );
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return false;
    }
  };

  const handleMarkInquiryRead = async (inquiryId: string) => {
    const path = `inquiries/${inquiryId}`;
    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    const path = `inquiries/${inquiryId}`;
    try {
      await deleteDoc(doc(db, 'inquiries', inquiryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-indigo-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!authUser) {
    return (
      <VisitorAuthGate
        t={t}
        lang={lang}
        displayLang={displayLang}
        onChangeLang={(code) => handleChangeDisplayLang(code)}
        onChangeDisplayLang={handleChangeDisplayLang}
        onSignIn={handleSignIn}
        step="google_signin"
      />
    );
  }

  if (!step2Done) {
    return (
      <VisitorAuthGate
        t={t}
        lang={lang}
        displayLang={displayLang}
        onChangeLang={(code) => handleChangeDisplayLang(code)}
        onChangeDisplayLang={handleChangeDisplayLang}
        onSignIn={handleSignIn}
        step="complete_account"
        signedInEmail={authUser.email || ''}
        initialFullName={draftName || profile?.fullName || authUser.displayName || ''}
        initialPhone={draftPhone || profile?.phone || ''}
        onCompleteStep2={handleCompleteStep2}
        onSwitchAccount={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-slate-900 flex flex-col">
      <div className="sticky top-0 z-30">
        <Header
          t={t}
          lang={lang}
          displayLang={displayLang}
          onChangeLang={(code) => handleChangeDisplayLang(code)}
          onChangeDisplayLang={handleChangeDisplayLang}
          onGoHome={handleGoHome}
          onVoiceError={(msg) => showToast('err', msg)}
          pendingRemindersCount={pendingRemindersCount}
          onOpenReminders={handleOpenReminders}
          onOpenServices={() => setServicesDrawerOpen(true)}
          onOpenMyAddresses={() => setMyAddressesOpen(true)}
          onOpenCityAdmins={() => setCityAdminsModalOpen(true)}
          onOpenHelpNumbers={() => setHelpNumbersModalOpen(true)}
          onOpenEmergency={() => setEmergencyModalOpen(true)}
          onOpenContact={() => setQuickContactOpen(true)}
          onOpenReels={() => {
            setPageMode('browse');
            setSelectedCategory('reels');
            setEditingPost(null);
            setComposerOpen(false);
          }}
          onOpenAccount={() => setAccountModalOpen(true)}
          userName={profile?.fullName?.trim() || authUser?.displayName?.trim() || draftName.trim()}
          userPhotoUrl={authUser.photoURL ?? ''}
          isSignedIn={Boolean(authUser)}
          onSignOut={() => void handleSignOut()}
          onSignIn={() => void handleSignIn()}
          unreadInquiriesCount={unreadInquiriesCount}
          onOpenUtilityRates={(section = 'all') => {
            setUtilityRatesSection(section);
            setUtilityRatesModalOpen(true);
          }}
          onSelectCategory={(cat) => {
            setPageMode('browse');
            setSelectedCategory(cat);
            setEditingPost(null);
            setComposerOpen(false);
          }}
          allCategories={allCategories}
          posts={locationScopedPosts}
          location={location}
          locationDrawerOpen={locationDrawerOpen}
          onToggleLocationDrawer={() => setLocationDrawerOpen((prev) => !prev)}
          customAddresses={customAddresses}
          isReelsActive={pageMode === 'browse' && selectedCategory === 'reels'}
          searchTerm={searchTerm}
          onChangeSearchTerm={handleChangePostsSearch}
          onSubmitSearch={handleSubmitTopSearch}
        />

        <LocationBar
          t={t}
          lang={lang}
          location={location}
          onChangeLocation={setLocation}
          drawerOpen={locationDrawerOpen}
          onDrawerOpenChange={setLocationDrawerOpen}
          onOpenAccount={() => setAccountModalOpen(true)}
          userName={profile?.fullName?.trim() || authUser?.displayName?.trim() || draftName.trim()}
          unreadInquiriesCount={unreadInquiriesCount}
          onOpenReels={() => {
            setPageMode('browse');
            setSelectedCategory('reels');
            setEditingPost(null);
            setComposerOpen(false);
          }}
          isReelsActive={pageMode === 'browse' && selectedCategory === 'reels'}
          pageMode={pageMode}
          publishRole={publishRoleChosen}
          categoriesOpen={sidebarCategoriesOpen}
          onOpenBrowseMode={handleOpenBrowseMode}
          civilCategories={leftCategories}
          proCategories={rightCategories}
          onSelectPublishCategory={handleSelectPublishCategory}
        />
      </div>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-2.5 sm:px-4 lg:px-6 py-3 sm:py-4">
        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className={`mb-3 px-4 py-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 ${
              toast.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
              aria-label={t.closeForm}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main workspace: active sidebar (Browse / Particulier / Pro) always on physical left */}
        <div className="flex items-start gap-2 sm:gap-3 lg:gap-4" dir="ltr">
          {/* LEFT SIDEBAR — Opens cleanly when View Posts or Publish Post is clicked */}
          {sidebarCategoriesOpen && !(pageMode === 'publish' && publishRoleChosen === null) && (
            <CategorySidebar
              title={
                pageMode === 'browse'
                  ? t.allCategoriesTitle
                  : publishRoleChosen === 'pro'
                    ? t.entryPro
                    : t.entryCivil
              }
              theme={
                pageMode === 'browse'
                  ? 'green'
                  : publishRoleChosen === 'pro'
                    ? 'red'
                    : 'blue'
              }
              column={pageMode === 'publish' && publishRoleChosen === 'pro' ? 'right' : 'left'}
              categories={
                pageMode === 'browse'
                  ? allCategories
                  : publishRoleChosen === 'pro'
                    ? rightCategories
                    : leftCategories
              }
              selectedCategory={selectedCategory}
              onSelectCategory={handleSelectCategoryFromSidebar}
              countsByCategory={countsByCategory}
              totalCount={locationScopedPosts.length}
              lang={lang}
              t={t}
              currentUserId={authUser?.uid ?? null}
              userName={profile?.fullName?.trim() || authUser?.displayName?.trim() || draftName.trim()}
              onOpenAccount={() => setAccountModalOpen(true)}
              onOpenAddModal={setAddModalColumn}
              onDeleteCustomCategory={handleDeleteCustomCategory}
              highlightForPublish={
                pageMode === 'publish' &&
                publishRoleChosen !== null &&
                !hasSelectedPublishCategory &&
                !editingPost
              }
              showUserButton={false}
              hideTopControls={true}
              videoCount={videoPostsCount}
              pageMode={pageMode}
              publishRole={publishRoleChosen}
              onOpenBrowseMode={handleOpenBrowseMode}
              onOpenPublishMode={handleOpenPublishMode}
              hideCategoriesList={false}
              onCloseCategoriesList={() => setSidebarCategoriesOpen(false)}
            />
          )}

          {/* CENTER — Wide main area (clean until viewing feed or writing a post) */}
          <div className="flex-1 min-w-0 space-y-3" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

            {pageMode === 'publish' && publishRoleChosen === null ? (
              /* Ask "Are you Civile or Pro?" before opening the corresponding column */
              <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs max-w-2xl mx-auto text-center space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {t.askRoleTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {t.askRoleSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => handleChoosePublishRole('civil')}
                    className="group p-4 sm:p-5 rounded-xl border-2 border-blue-300 bg-blue-50/70 hover:bg-blue-600 hover:border-blue-700 text-start transition-all cursor-pointer flex items-start gap-3"
                  >
                    <span className="w-11 h-11 rounded-xl bg-blue-600 text-white group-hover:bg-white group-hover:text-blue-700 flex items-center justify-center shrink-0 transition-colors">
                      <Users className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-blue-950 group-hover:text-white transition-colors">
                        {t.entryCivil}
                      </span>
                      <span className="block text-xs text-blue-800/85 group-hover:text-blue-50 mt-1 leading-relaxed transition-colors">
                        {t.civilChoiceDesc}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChoosePublishRole('pro')}
                    className="group p-4 sm:p-5 rounded-xl border-2 border-red-300 bg-red-50/70 hover:bg-red-600 hover:border-red-700 text-start transition-all cursor-pointer flex items-start gap-3"
                  >
                    <span className="w-11 h-11 rounded-xl bg-red-600 text-white group-hover:bg-white group-hover:text-red-700 flex items-center justify-center shrink-0 transition-colors">
                      <Briefcase className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-red-950 group-hover:text-white transition-colors">
                        {t.entryPro}
                      </span>
                      <span className="block text-xs text-red-800/85 group-hover:text-red-50 mt-1 leading-relaxed transition-colors">
                        {t.proChoiceDesc}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={videoRolePromptOpen}
                    onClick={() => setVideoRolePromptOpen((prev) => !prev)}
                    className="group p-4 sm:p-5 rounded-xl border-2 border-fuchsia-300 bg-fuchsia-50/70 hover:bg-fuchsia-600 hover:border-fuchsia-700 text-start transition-all cursor-pointer flex items-start gap-3"
                  >
                    <span className="w-11 h-11 rounded-xl bg-fuchsia-600 text-white group-hover:bg-white group-hover:text-fuchsia-700 flex items-center justify-center shrink-0 transition-colors">
                      <Film className="w-5 h-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-fuchsia-950 group-hover:text-white transition-colors">
                        {lang === 'ar'
                          ? 'نشر فيديو'
                          : lang === 'en'
                            ? 'Publish Video'
                            : 'Publier une vidéo'}
                      </span>
                      <span className="block text-xs text-fuchsia-800/85 group-hover:text-fuchsia-50 mt-1 leading-relaxed transition-colors">
                        {lang === 'ar'
                          ? 'شارك فيديو قصير أو ريل مع سكان مدينتك'
                          : lang === 'en'
                            ? 'Share a short video or reel with your city'
                            : 'Partagez une courte vidéo ou un reel avec votre ville'}
                      </span>
                    </span>
                  </button>
                </div>

                {videoRolePromptOpen && (
                  <div className="rounded-xl border-2 border-fuchsia-200 bg-fuchsia-50/60 p-4 space-y-3">
                    <div className="text-sm font-bold text-slate-900">
                      {lang === 'ar'
                        ? 'هل تريد نشر الفيديو كـ بارتيكلي (فرد) أم بروفيسيونال (مهني)؟'
                        : lang === 'en'
                          ? 'Do you want to publish this video as Private or Professional?'
                          : 'Souhaitez-vous publier cette vidéo en Particulier ou Professionnel ?'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-md mx-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setVideoRolePromptOpen(false);
                          handleSelectPublishCategory('civil', 'reels');
                        }}
                        className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Users className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'بارتيكلي (فرد)'
                            : lang === 'en'
                              ? 'Private'
                              : 'Particulier'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoRolePromptOpen(false);
                          handleSelectPublishCategory('pro', 'reels');
                        }}
                        className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Briefcase className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'بروفيسيونال (مهني)'
                            : lang === 'en'
                              ? 'Professional'
                              : 'Professionnel'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            ) : (
              <>
                {/* In Publish mode after choosing Civile or Pro: role switcher + composer */}
                {pageMode === 'publish' && publishRoleChosen !== null && (
                  <div className="space-y-2">
                    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-white font-bold ${
                            publishRoleChosen === 'pro' ? 'bg-red-600' : 'bg-blue-600'
                          }`}
                        >
                          {publishRoleChosen === 'pro' ? (
                            <Briefcase className="w-3.5 h-3.5" />
                          ) : (
                            <Users className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {publishRoleChosen === 'pro' ? t.entryPro : t.entryCivil}
                          </span>
                        </span>
                        <span className="text-slate-500 hidden sm:inline">
                          {t.askRoleTitle}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleChoosePublishRole('civil')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            publishRoleChosen === 'civil'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          {t.entryCivil}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChoosePublishRole('pro')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            publishRoleChosen === 'pro'
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-700'
                          }`}
                        >
                          {t.entryPro}
                        </button>
                      </div>
                    </div>

                    <PostComposer
                      t={t}
                      lang={lang}
                      entryMode={publishRoleChosen}
                      location={location}
                      postCategories={postCategories}
                      defaultCategory={defaultComposerCategory}
                      hasSelectedCategory={hasSelectedPublishCategory}
                      isSignedIn={Boolean(authUser)}
                      isProfileComplete={isProfileComplete}
                      isOfficialAdmin={isOfficialAdmin}
                      verifiedRoles={verifiedRoles}
                      officialAgencyDefault={officialAgencyDefault}
                      profile={profile}
                      authorUid={authUser?.uid ?? null}
                      editingPost={editingPost}
                      civilPostsUsedToday={civilPostsUsedToday}
                      isOpen={composerOpen}
                      onToggleOpen={setComposerOpen}
                      onCancelEdit={() => setEditingPost(null)}
                      onSubmit={handlePublishOrUpdatePost}
                      onOpenAccount={() => setAccountModalOpen(true)}
                      canPublishHere={publishLocationAccess.allowed}
                      isRegionAdminForTarget={
                        publishLocationAccess.isRegionAdmin && !publishLocationAccess.isResident
                      }
                      residentCity={profile?.city && profile.city !== ALL_CITIES_VALUE ? profile.city : ''}
                      onSwitchToResidentCity={() => {
                        if (profile?.country && profile.region && profile.city && profile.city !== ALL_CITIES_VALUE) {
                          setLocation({
                            country: profile.country,
                            region: profile.region,
                            city: profile.city,
                            neighborhood: ALL_NEIGHBORHOODS_VALUE,
                            street: '',
                            postalCode: '',
                          });
                        }
                      }}
                    />
                  </div>
                )}

                {pageMode === 'browse' && (
                  <>
                {/* Scope toggle bar */}
                <section className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                    {activeCategoryMeta.label[lang]}
                    {searchTerm.trim() ? ` · “${searchTerm.trim()}”` : ''}
                  </span>

                  <div className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
                    <button
                      type="button"
                      onClick={() => setScopeAllCities(false)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        !scopeAllCities
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {t.selectedCityOnly}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeAllCities(true)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        scopeAllCities
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {t.allCitiesToggle}
                    </button>
                  </div>
                </section>

                    {/* Retailer Catalogs, Websites, Apps & City Addresses */}
                    {selectedCategory === 'promos' ? (
                      <StoresCatalogPanel t={t} location={location} />
                    ) : (
                      pageMode === 'browse' &&
                      matchingSearchStores.length > 0 && (
                        <StoresCatalogPanel
                          t={t}
                          location={location}
                          storesOverride={matchingSearchStores}
                          compact
                        />
                      )
                    )}

                    {/* Reels Strip & Vertical Video Player */}
                    {pageMode === 'browse' && (selectedCategory === 'reels' || selectedCategory === 'all') && (
                      <ReelsStripAndPlayer
                        t={t}
                        lang={lang}
                        reels={cityRealVideos}
                        isDedicatedView={selectedCategory === 'reels'}
                        onOpenReelsSection={() => setSelectedCategory('reels')}
                      />
                    )}

                    {/* Free viewing notice banner for the city */}
                    <div className="px-3 py-1.5 rounded-lg bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between gap-2 text-[11px] text-emerald-900">
                      <span className="flex items-center gap-1.5 font-medium truncate">
                        <span aria-hidden="true">📖</span>
                        <span className="truncate">{t.freeReadCityNotice}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-emerald-800 border border-emerald-200 shrink-0">
                        {location.city !== ALL_CITIES_VALUE ? location.city : location.country}
                      </span>
                    </div>

                    {/* Active Feed Heading */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <h1 className="text-sm font-bold text-slate-900">
                          {activeCategoryMeta.label[lang]}
                        </h1>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {visiblePosts.length}{' '}
                          {visiblePosts.length <= 1 ? t.feedCountOne : t.feedCountMany}
                        </span>
                      </div>

                      {(selectedCategory !== 'all' || searchTerm) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory('all');
                            setSearchTerm('');
                          }}
                          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          {t.emptyResetFilters}
                        </button>
                      )}
                    </div>

                    {/* Feed filter for On-call Doctor & Duty Pharmacy */}
                    {selectedCategory === 'health' && (
                      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-rose-50/70 border border-rose-200 rounded-xl text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setHealthGardeFilter('all')}
                          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                            healthGardeFilter === 'all'
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'text-rose-950 hover:bg-rose-100'
                          }`}
                        >
                          {t.healthGardeFilterAll}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHealthGardeFilter('doctor')}
                          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                            healthGardeFilter === 'doctor'
                              ? 'bg-sky-600 text-white shadow-xs'
                              : 'text-sky-950 hover:bg-sky-100'
                          }`}
                        >
                          <span>🩺</span>
                          <span>{t.doctorRoleOption}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setHealthGardeFilter('pharmacy')}
                          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                            healthGardeFilter === 'pharmacy'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-emerald-950 hover:bg-emerald-100'
                          }`}
                        >
                          <span>💊</span>
                          <span>{t.pharmacyRoleOption}</span>
                        </button>
                      </div>
                    )}

                    {/* Feed list */}
                    {postsLoading ? (
                      <div className="space-y-3" aria-busy="true">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 animate-pulse"
                          >
                            <div className="h-4 w-1/3 bg-slate-200 rounded" />
                            <div className="h-5 w-3/4 bg-slate-200 rounded" />
                            <div className="h-3.5 w-full bg-slate-100 rounded" />
                          </div>
                        ))}
                      </div>
                    ) : visiblePosts.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center space-y-3">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                          {t.emptyTitle}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                          {t.emptyDesc}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {(selectedCategory !== 'all' || searchTerm || !scopeAllCities) && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCategory('all');
                                setSearchTerm('');
                                setScopeAllCities(true);
                              }}
                              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              {t.emptyResetFilters}
                            </button>
                          )}

                          {isProfileComplete && posts.length === 0 && (
                            <button
                              type="button"
                              disabled={seedingSamples}
                              onClick={handleLoadSamples}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{seedingSamples ? t.loadSampleLoading : t.loadSampleButton}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {visiblePosts.map((post) => (
                          <PostFeedCard
                            key={post.id}
                            post={post}
                            allCategories={allCategories}
                            lang={lang}
                            t={t}
                            isAuthor={Boolean(authUser && post.authorId === authUser.uid)}
                            canDelete={Boolean(
                              (authUser?.emailVerified && authUser.email === 'elbyadi@hotmail.com') ||
                                checkCanPublishAtLocation(post.country, post.region, post.city)
                                  .isRegionAdmin
                            )}
                            onEdit={(item) => {
                              const customCat = customCategories.find((c) => c.id === item.category);
                              const isProTarget =
                                Boolean(item.siret) ||
                                Boolean(item.isOfficialVerified) ||
                                (customCat
                                  ? customCat.column === 'right'
                                  : !CIVIL_PUBLISH_CATEGORY_IDS.has(item.category));
                              const targetRole: EntryMode = isProTarget ? 'pro' : 'civil';
                              setEntryMode(targetRole);
                              setPublishRoleChosen(targetRole);
                              setPageMode('publish');
                              setSelectedCategory(item.category);
                              setEditingPost(item);
                              setComposerOpen(true);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            onDelete={handleDeletePost}
                            onReport={(item) => setReportingPost(item)}
                            onOpenContactRelay={(item) => setContactRelayPost(item)}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Account Info Modal (opened by clicking the green username button) */}
      {accountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t.authHeading}
          onClick={() => setAccountModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-white">
              <h3 className="text-base font-bold text-slate-900">{t.authHeading}</h3>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label={t.closeForm}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
              {/* Messages Inbox Entry inside Personal Info */}
              {authUser && (
                <button
                  type="button"
                  onClick={() => {
                    setAccountModalOpen(false);
                    setInboxModalOpen(true);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white flex items-center justify-between gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                    <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'علبة الرسائل وطلبات التواصل'
                        : lang === 'en'
                          ? 'Messages & Inquiries Inbox'
                          : 'Boîte de messages et demandes'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    {unreadInquiriesCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10.5px] font-extrabold">
                        {unreadInquiriesCount}{' '}
                        {lang === 'ar' ? 'جديد' : lang === 'en' ? 'new' : 'nouv.'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-white/15 text-indigo-100 text-[10.5px] font-bold">
                        {receivedInquiries.length}
                      </span>
                    )}
                  </span>
                </button>
              )}

              <AuthProfileCard
                t={t}
                lang={lang}
                authUser={authUser}
                profile={profile}
                isProfileComplete={isProfileComplete}
                draftName={draftName}
                draftPhone={draftPhone}
                draftPostalAddress={draftPostalAddress}
                draftCountry={draftCountry}
                draftRegion={draftRegion}
                draftCity={draftCity}
                currentLocation={location}
                onChangeDraftName={setDraftName}
                onChangeDraftPhone={setDraftPhone}
                onChangeDraftPostalAddress={setDraftPostalAddress}
                onChangeDraftResidence={(c, r, cityVal) => {
                  setDraftCountry(c);
                  setDraftRegion(r);
                  setDraftCity(cityVal);
                }}
                onSignIn={handleSignIn}
                onSignOut={async () => {
                  await handleSignOut();
                  setAccountModalOpen(false);
                }}
                onSaveProfile={handleSaveProfile}
                userPosts={posts.filter((p) => Boolean(authUser && p.authorId === authUser.uid))}
                remindersCount={reminders.length}
                onDeletePost={handleDeletePost}
                onEditPost={(item) => {
                  setAccountModalOpen(false);
                  const customCat = customCategories.find((c) => c.id === item.category);
                  const isProTarget =
                    Boolean(item.siret) ||
                    Boolean(item.isOfficialVerified) ||
                    (customCat
                      ? customCat.column === 'right'
                      : !CIVIL_PUBLISH_CATEGORY_IDS.has(item.category));
                  const targetRole: EntryMode = isProTarget ? 'pro' : 'civil';
                  setEntryMode(targetRole);
                  setPublishRoleChosen(targetRole);
                  setPageMode('publish');
                  setSelectedCategory(item.category);
                  setEditingPost(item);
                  setComposerOpen(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Report Post Modal */}
      {reportingPost && (
        <ReportPostModal
          t={t}
          post={reportingPost}
          isSignedIn={Boolean(authUser)}
          onClose={() => setReportingPost(null)}
          onOpenAccount={() => setAccountModalOpen(true)}
          onSubmitReport={handleSubmitReport}
        />
      )}

      {/* Add Custom Category Modal */}
      {addModalColumn && (
        <AddCategoryModal
          t={t}
          column={addModalColumn}
          isSignedIn={Boolean(authUser)}
          onClose={() => setAddModalColumn(null)}
          onSignIn={handleSignIn}
          onCreate={handleCreateCustomCategory}
        />
      )}

      {/* Appointments & Voice Reminders Modal */}
      {remindersModalOpen && (
        <RemindersModal
          t={t}
          lang={lang}
          isSignedIn={Boolean(authUser)}
          reminders={reminders}
          initialDraftText={reminderDraftText}
          onClose={() => {
            setRemindersModalOpen(false);
            setReminderDraftText('');
          }}
          onOpenAccount={() => setAccountModalOpen(true)}
          onVoiceError={(msg) => showToast('err', msg)}
          onAdd={handleAddReminder}
          onToggleDone={handleToggleReminderDone}
          onDelete={handleDeleteReminder}
        />
      )}

      {/* Ringing Phone Alarm Modal Dialog */}
      {activeAlarmReminder && (
        <AppointmentAlarmModal
          t={t}
          lang={lang}
          reminder={activeAlarmReminder}
          onDismiss={() => {
            stopAppointmentAlarm();
            setActiveAlarmReminder(null);
          }}
          onSnooze={handleSnoozeReminder}
          onOpenRemindersList={() => {
            stopAppointmentAlarm();
            setActiveAlarmReminder(null);
            setRemindersModalOpen(true);
          }}
        />
      )}

      {/* City Administrations & Addresses Modal */}
      {cityAdminsModalOpen && (
        <CityAdminsModal
          t={t}
          lang={lang}
          location={location}
          onClose={() => setCityAdminsModalOpen(false)}
        />
      )}

      {/* Help & Technical Assistance Numbers Modal */}
      {helpNumbersModalOpen && (
        <HelpNumbersModal
          t={t}
          lang={lang}
          country={location.country}
          onClose={() => setHelpNumbersModalOpen(false)}
        />
      )}

      {/* Utility Rates Modal (Electricity/Gas, Internet, Fuel) */}
      {utilityRatesModalOpen && (
        <UtilityRatesModal
          t={t}
          lang={lang}
          country={location.country}
          initialSection={utilityRatesSection}
          onProvidersChanged={setSavedProviders}
          onClose={() => setUtilityRatesModalOpen(false)}
        />
      )}

      {/* Emergency Numbers Modal */}
      {emergencyModalOpen && (
        <EmergencyModal
          t={t}
          lang={lang}
          country={location.country}
          onClose={() => setEmergencyModalOpen(false)}
        />
      )}

      {/* Quick Contact Top Panel (Phone / Email) */}
      {quickContactOpen && (
        <QuickContactModal
          t={t}
          lang={lang}
          onClose={() => setQuickContactOpen(false)}
        />
      )}

      {/* Services Drawer (Vertical drawer on the left with city-specific everyday services) */}
      <ServicesDrawer
        isOpen={servicesDrawerOpen}
        onClose={() => setServicesDrawerOpen(false)}
        t={t}
        lang={lang}
        location={location}
        onOpenCityAdmins={() => setCityAdminsModalOpen(true)}
        onOpenEmergency={() => setEmergencyModalOpen(true)}
        onOpenHelpNumbers={() => setHelpNumbersModalOpen(true)}
        onOpenUtilityRates={(section = 'all') => {
          setUtilityRatesSection(section);
          setUtilityRatesModalOpen(true);
        }}
        onOpenMyAddresses={() => setMyAddressesOpen(true)}
        savedProviders={savedProviders}
        onOpenContact={() => setQuickContactOpen(true)}
        onOpenReels={() => {
          setPageMode('browse');
          setSelectedCategory('reels');
          setEditingPost(null);
          setComposerOpen(false);
        }}
        onSelectCategory={(cat) => {
          setPageMode('browse');
          setSelectedCategory(cat);
          setEditingPost(null);
          setComposerOpen(false);
        }}
        onSearchPosts={(q) => {
          setSearchTerm(q);
          setPageMode('browse');
        }}
      />

      {/* My Addresses Modal (مي ادريس) */}
      {myAddressesOpen && (
        <MyAddressesModal
          lang={lang}
          location={location}
          onProvidersChanged={setSavedProviders}
          onCustomAddressesChanged={setCustomAddresses}
          onClose={() => setMyAddressesOpen(false)}
        />
      )}

      {/* Privacy-Safe Code Relay Contact Modal */}
      {contactRelayPost && (
        <ContactPostModal
          post={contactRelayPost}
          lang={lang}
          isSignedIn={Boolean(authUser)}
          profile={profile}
          onOpenAccount={() => setAccountModalOpen(true)}
          onSendInquiry={handleSendInquiry}
          onClose={() => setContactRelayPost(null)}
        />
      )}

      {/* Relay Inbox Modal */}
      {inboxModalOpen && (
        <InboxModal
          lang={lang}
          country={location.country}
          senderName={profile?.fullName || authUser?.displayName || 'Utilisateur'}
          received={receivedInquiries}
          sent={sentInquiries}
          onMarkRead={handleMarkInquiryRead}
          onDelete={handleDeleteInquiry}
          onReplyInquiry={handleSendInquiry}
          onClose={() => setInboxModalOpen(false)}
        />
      )}

      {/* Floating Up / Down scroll arrows visible on every page */}
      <ScrollArrows lang={lang} />
    </div>
  );
}

export default function App() {
  const [guardAccount, setGuardAccount] = useState<GuardAccountSnapshot>(() => ({
    lang: loadSavedLang(),
    isSignedIn: false,
    fullName: '',
    phone: '',
    email: '',
    postalAddress: '',
    postalCode: '',
    userCountry: '',
    userRegion: '',
    userCity: '',
  }));
  const t = TRANSLATIONS[guardAccount.lang];
  return (
    <ErrorBoundary
      title={t.errorBoundaryTitle}
      body={t.errorBoundaryBody}
      retryLabel={t.errorBoundaryRetry}
    >
      <OfflineIndicator lang={guardAccount.lang} />
      <SmartGuardGate
        lang={guardAccount.lang}
        isSignedIn={guardAccount.isSignedIn}
        userName={guardAccount.fullName}
        userPhone={guardAccount.phone}
        userEmail={guardAccount.email}
        postalAddress={guardAccount.postalAddress}
        postalCode={guardAccount.postalCode}
        userCountry={guardAccount.userCountry}
        userRegion={guardAccount.userRegion}
        userCity={guardAccount.userCity}
        appName="Vie&Ville"
      >
        <AmigoLocalApp onGuardAccountChange={setGuardAccount} />
      </SmartGuardGate>
    </ErrorBoundary>
  );
}
