import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Building2,
  CalendarClock,
  ChevronDown,
  ExternalLink,
  FileText,
  Film,
  Globe2,
  LayoutGrid,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  PhoneCall,
  Search,
  Siren,
  Sparkles,
  UserCircle2,
  Wrench,
  X,
  Zap,
  Wifi,
  Fuel,
  Tag,
} from 'lucide-react';
import { HeaderGuardControl } from './HeaderGuardControl';
import type {
  CategoryDefinition,
  FilterCategoryId,
  Language,
  LocalPost,
  LocationSelection,
} from '../types';
import type { Translations } from '../data/i18n';
import { VoiceMicButton } from './VoiceMicButton';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ADDRESS_CATEGORIES,
  CITIZEN_ESSENTIAL_LINKS,
  loadSavedAddresses,
  type CustomAddressEntry,
} from './MyAddressesModal';
import {
  DISPLAY_LANG_OPTIONS,
  getDisplayLanguageOption,
  type DisplayLanguage,
} from '../data/extraLanguages';
import {
  fetchAllCountries,
  formatCountryOptionLabel,
  getInitialCountries,
  type GeoCountryOption,
} from '../data/geoService';

interface HeaderProps {
  t: Translations;
  lang: Language;
  displayLang?: DisplayLanguage;
  onChangeLang: (lang: Language) => void;
  onChangeDisplayLang?: (code: DisplayLanguage) => void;
  onGoHome?: () => void;
  onVoiceError?: (message: string) => void;
  pendingRemindersCount: number;
  onOpenReminders: (initialText?: string) => void;
  onOpenServices: () => void;
  onOpenMyAddresses: () => void;
  onOpenCityAdmins: () => void;
  onOpenEmergency: () => void;
  onOpenHelpNumbers: () => void;
  onOpenContact: () => void;
  onOpenReels: () => void;
  onOpenAccount?: () => void;
  userName?: string;
  userPhotoUrl?: string;
  isSignedIn?: boolean;
  onSignOut?: () => void;
  onSignIn?: () => void;
  unreadInquiriesCount?: number;
  onOpenUtilityRates?: (section?: 'all' | 'energy' | 'internet' | 'fuel') => void;
  onSelectCategory?: (category: FilterCategoryId) => void;
  allCategories?: CategoryDefinition[];
  posts?: LocalPost[];
  location?: LocationSelection;
  locationDrawerOpen?: boolean;
  onToggleLocationDrawer?: () => void;
  customAddresses?: CustomAddressEntry[];
  isReelsActive?: boolean;
  searchTerm: string;
  onChangeSearchTerm: (value: string) => void;
  onSubmitSearch: () => void;
}

const LANG_OPTIONS: { code: Language; short: string; full: string }[] = [
  { code: 'fr', short: 'FR', full: 'Français' },
  { code: 'ar', short: 'AR', full: 'العربية' },
  { code: 'en', short: 'EN', full: 'English' },
];

interface QuickActionEntry {
  id: string;
  label: string;
  subtitle: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  onRun: () => void;
  externalUrl?: string;
}

export function Header({
  t,
  lang,
  displayLang,
  onChangeLang,
  onChangeDisplayLang,
  onGoHome,
  onVoiceError,
  pendingRemindersCount,
  onOpenReminders,
  onOpenServices,
  onOpenMyAddresses,
  onOpenCityAdmins,
  onOpenEmergency,
  onOpenHelpNumbers,
  onOpenContact,
  onOpenReels,
  onOpenAccount,
  userName,
  userPhotoUrl,
  isSignedIn = false,
  onSignOut,
  onSignIn,
  unreadInquiriesCount = 0,
  onOpenUtilityRates,
  onSelectCategory,
  allCategories = [],
  posts = [],
  location,
  locationDrawerOpen = false,
  onToggleLocationDrawer,
  customAddresses = [],
  isReelsActive = false,
  searchTerm,
  onChangeSearchTerm,
  onSubmitSearch,
}: HeaderProps) {
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [countries, setCountries] = useState<GeoCountryOption[]>(() => getInitialCountries());
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const activeDisplayLang: DisplayLanguage = displayLang ?? lang;
  const activeLangOption = getDisplayLanguageOption(activeDisplayLang);
  const cityName =
    location && location.city && location.city !== '__ALL_CITIES__'
      ? location.city
      : location?.country ?? '';

  useEffect(() => {
    let active = true;
    fetchAllCountries(lang).then((list) => {
      if (active) setCountries(list);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  const activeCountryOpt = location
    ? countries.find((c) => c.name === location.country)
    : undefined;
  const countryDisplayLabel = activeCountryOpt
    ? formatCountryOptionLabel(activeCountryOpt, lang)
    : location?.country ?? '';

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [langMenuOpen]);

  useEffect(() => {
    if (!searchExpanded) return;
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchExpanded(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchExpanded(false);
        searchInputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [searchExpanded]);

  const closeSearch = () => {
    setSearchExpanded(false);
    searchInputRef.current?.blur();
  };

  // Build searchable catalog of all app sections/services
  const quickActions: QuickActionEntry[] = useMemo(() => {
    const items: QuickActionEntry[] = [
      {
        id: 'services',
        label: t.servicesButton,
        subtitle: t.servicesDrawerSubtitle,
        keywords: 'services خدمات توصيل delivery vtc taxi restaurants مطاعم hotels فنادق bقالة supermarket',
        icon: LayoutGrid,
        iconClass: 'text-amber-600',
        onRun: onOpenServices,
      },
      {
        id: 'my_addresses',
        label: 'Mes Choix',
        subtitle:
          lang === 'ar'
            ? 'Doctolib، Ameli، Mon espace santé، طلب السكن، CAF، الضرائب وكل روابط المواطن'
            : lang === 'en'
              ? 'Doctolib, Ameli, Mon espace santé, housing, CAF, taxes & citizen links'
              : 'Doctolib, Ameli, Mon espace santé, demande de logement, CAF, impôts & liens citoyens',
        keywords:
          'mes choix مي شوا مي ادريس adresses addresses شركات doctolib دوك ليبر ameli مو كونت املي espace sante اصباص صوناي اصباص صونتي logement دودومند لوجمو سكن edf engie orange caf impots france travail ants anef mutuelle mairie social كهرباء غاز نت وقود ميتويل كاف ميري صوصيال ضرائب',
        icon: BookmarkCheck,
        iconClass: 'text-indigo-700',
        onRun: onOpenMyAddresses,
      },
      {
        id: 'admins',
        label: t.servicesAdminsTitle,
        subtitle: t.servicesAdminsDesc,
        keywords: 'ادارات mairie prefecture police administration بلدية ولاية',
        icon: Building2,
        iconClass: 'text-blue-700',
        onRun: onOpenCityAdmins,
      },
      {
        id: 'emergency',
        label: t.emergencyButton,
        subtitle: t.servicesEmergencyDesc,
        keywords: 'طوارئ اسعاف شرطة إطفاء emergency urgence samu pompiers 15 17 18 112',
        icon: Siren,
        iconClass: 'text-red-600',
        onRun: onOpenEmergency,
      },
      {
        id: 'craftsmen',
        label: t.servicesCraftsmenTitle,
        subtitle: t.servicesCraftsmenDesc,
        keywords: 'حرفيين سباك كهربائي artisans dépannage plombier électricien',
        icon: Wrench,
        iconClass: 'text-amber-700',
        onRun: onOpenHelpNumbers,
      },
      {
        id: 'reminders',
        label: t.remindersButton,
        subtitle: lang === 'ar' ? 'مواعيدي وتذكيراتي' : lang === 'en' ? 'Appointments & reminders' : 'Rendez-vous & rappels',
        keywords: 'مواعيد تذكير reminders rendez-vous rappels rdv',
        icon: CalendarClock,
        iconClass: 'text-indigo-700',
        onRun: () => onOpenReminders(),
      },
      {
        id: 'reels',
        label: t.reelHeaderButton,
        subtitle: t.servicesReelsDesc,
        keywords: 'ريل فيديو reels video shorts',
        icon: Film,
        iconClass: 'text-fuchsia-600',
        onRun: onOpenReels,
      },
      {
        id: 'contact',
        label: t.servicesContactTitle,
        subtitle: t.servicesContactDesc,
        keywords: 'اتصال تواصل هاتف ايميل contact email phone',
        icon: PhoneCall,
        iconClass: 'text-emerald-700',
        onRun: onOpenContact,
      },
      {
        id: 'gemini',
        label: t.servicesGeminiTitle,
        subtitle: t.servicesGeminiDesc,
        keywords: 'gemini ذكاء اصطناعي ai assistant سؤال',
        icon: Sparkles,
        iconClass: 'text-purple-700',
        onRun: () => {},
        externalUrl: 'https://gemini.google.com/',
      },
    ];

    if (onOpenUtilityRates) {
      items.push(
        {
          id: 'energy',
          label: t.electricityGasPrice,
          subtitle: lang === 'ar' ? 'أسعار وعروض الكهرباء والغاز' : 'Électricité & gaz',
          keywords: 'كهرباء غاز طاقة electricity gas energie edf engie total',
          icon: Zap,
          iconClass: 'text-amber-600',
          onRun: () => onOpenUtilityRates('energy'),
        },
        {
          id: 'internet',
          label: t.internetPrice,
          subtitle: lang === 'ar' ? 'أسعار وعروض الإنترنت والألياف' : 'Box fibre & internet',
          keywords: 'نت انترنت wifi fibre orange sfr bouygues free inwi iam',
          icon: Wifi,
          iconClass: 'text-blue-600',
          onRun: () => onOpenUtilityRates('internet'),
        },
        {
          id: 'fuel',
          label: t.fuelPrice,
          subtitle: lang === 'ar' ? 'أسعار الوقود ومحطات البنزين' : 'Essence, gazole & stations',
          keywords: 'وقود بنزين غازوال fuel carburant diesel station essence',
          icon: Fuel,
          iconClass: 'text-emerald-600',
          onRun: () => onOpenUtilityRates('fuel'),
        }
      );
    }

    if (onOpenAccount) {
      items.push({
        id: 'account',
        label: lang === 'ar' ? 'حسابي' : lang === 'en' ? 'My Account' : 'Mon compte',
        subtitle: lang === 'ar' ? 'تسجيل الدخول والملف الشخصي' : 'Profil & connexion',
        keywords: 'حساب دخول بروفايل account compte profil login',
        icon: UserCircle2,
        iconClass: 'text-slate-700',
        onRun: onOpenAccount,
      });
    }

    return items;
  }, [
    t,
    lang,
    onOpenServices,
    onOpenMyAddresses,
    onOpenCityAdmins,
    onOpenEmergency,
    onOpenHelpNumbers,
    onOpenReminders,
    onOpenReels,
    onOpenContact,
    onOpenUtilityRates,
    onOpenAccount,
  ]);

  const query = searchTerm.trim().toLowerCase();

  // Compute live unified search hits across every part of the app
  const unifiedResults = useMemo(() => {
    if (!searchExpanded) {
      return {
        categories: [] as CategoryDefinition[],
        actions: [] as QuickActionEntry[],
        addresses: [] as Array<{ id: string; label: string; group: string; url?: string; phone?: string }>,
        posts: [] as LocalPost[],
      };
    }

    if (!query) {
      return {
        categories: allCategories.slice(0, 6),
        actions: quickActions.slice(0, 6),
        addresses: customAddresses.slice(0, 4).map((c) => ({
          id: c.id,
          label: c.companyName,
          group: c.categoryLabel,
          url: c.url,
          phone: c.phone,
        })),
        posts: [] as LocalPost[],
      };
    }

    const matchedCategories = allCategories
      .filter((c) => {
        const label = (c.label?.[lang] ?? '').toLowerCase();
        const labelFr = (c.label?.fr ?? '').toLowerCase();
        const labelAr = (c.label?.ar ?? '').toLowerCase();
        const labelEn = (c.label?.en ?? '').toLowerCase();
        return (
          label.includes(query) ||
          labelFr.includes(query) ||
          labelAr.includes(query) ||
          labelEn.includes(query) ||
          c.id.toLowerCase().includes(query)
        );
      })
      .slice(0, 5);

    const matchedActions = quickActions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(query) ||
          a.subtitle.toLowerCase().includes(query) ||
          a.keywords.toLowerCase().includes(query)
      )
      .slice(0, 6);

    const addressHits: Array<{
      id: string;
      label: string;
      group: string;
      url?: string;
      phone?: string;
    }> = [];

    // Custom added addresses
    for (const c of customAddresses) {
      if (
        c.companyName.toLowerCase().includes(query) ||
        c.categoryLabel.toLowerCase().includes(query) ||
        (c.note ?? '').toLowerCase().includes(query)
      ) {
        addressHits.push({
          id: `custom_${c.id}`,
          label: c.companyName,
          group: c.categoryLabel,
          url: c.url,
          phone: c.phone,
        });
      }
    }

      // Essential citizen direct links (Doctolib, Ameli, Mon espace santé, Demande de logement, etc.)
      for (const link of CITIZEN_ESSENTIAL_LINKS) {
        if (
          (link.name.toLowerCase().includes(query) ||
            link.subtitle[lang].toLowerCase().includes(query) ||
            link.keywords.toLowerCase().includes(query)) &&
          !addressHits.some((h) => h.label.toLowerCase() === link.name.toLowerCase())
        ) {
          addressHits.push({
            id: `citizen_${link.id}`,
            label: link.name,
            group: link.subtitle[lang],
            url: link.url,
          });
        }
        if (addressHits.length >= 6) break;
      }

      // Saved preset providers + presets catalog
      const savedMap = loadSavedAddresses();
      for (const cat of ADDRESS_CATEGORIES) {
        if (addressHits.length >= 6) break;
        const catLabel = cat.label[lang];
        const savedEntry = savedMap[cat.key];
        if (
          savedEntry &&
          (savedEntry.companyName.toLowerCase().includes(query) ||
            catLabel.toLowerCase().includes(query))
        ) {
          addressHits.push({
            id: `saved_${cat.key}`,
            label: savedEntry.companyName,
            group: catLabel,
            url: savedEntry.url,
          });
        }
        for (const preset of cat.presets(cityName)) {
          if (
            preset.name.toLowerCase().includes(query) &&
            !addressHits.some((h) => h.label.toLowerCase() === preset.name.toLowerCase())
          ) {
            addressHits.push({
              id: `preset_${cat.key}_${preset.id}`,
              label: preset.name,
              group: catLabel,
              url: preset.url,
            });
          }
        }
        if (addressHits.length >= 6) break;
      }

    const matchedPosts = posts
      .filter((p) => {
        const hay = `${p.title ?? ''} ${p.description ?? ''} ${p.authorName ?? ''} ${p.neighborhood ?? ''} ${p.address ?? ''} ${p.taggedEntity ?? ''} ${p.officialAgency ?? ''} ${p.sourceLabel ?? ''} ${p.category ?? ''}`.toLowerCase();
        return hay.includes(query);
      })
      .slice(0, 5);

    return {
      categories: matchedCategories,
      actions: matchedActions,
      addresses: addressHits.slice(0, 6),
      posts: matchedPosts,
    };
  }, [searchExpanded, query, allCategories, quickActions, customAddresses, posts, lang, cityName]);

  const totalMatches =
    unifiedResults.categories.length +
    unifiedResults.actions.length +
    unifiedResults.addresses.length +
    unifiedResults.posts.length;

  return (
    <header className="bg-blue-400 border-b border-blue-500">
      <div className="max-w-[1440px] mx-auto px-2 sm:px-3 lg:px-4 py-1.5 flex flex-col gap-1.5">
        {/* Top Security & Account Bar:
            1) Logo & Name | 2) My Account | 3) Sign Out / In | 4) Language */}
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="flex items-center justify-between gap-1.5 sm:gap-2 flex-nowrap min-w-0"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-nowrap overflow-x-auto no-scrollbar">
            {/* 1) Logo & App Name */}
            <button
              type="button"
              onClick={() => onGoHome?.()}
              className="inline-flex items-center gap-1 whitespace-nowrap min-w-0 cursor-pointer group shrink-0"
            >
              <span className="w-7 h-7 rounded-lg bg-white/90 text-black flex items-center justify-center group-hover:bg-white transition-colors shrink-0 shadow-xs">
                <Globe2 className="w-4 h-4 text-blue-700" />
              </span>
              <span className="text-[12.5px] sm:text-[15px] font-bold tracking-tight text-slate-900 font-display truncate max-w-[92px] sm:max-w-none">
                {t.brandName}
              </span>
            </button>

            {/* 2) My Account Button (avatar/icon + name) */}
            {onOpenAccount && (
              <button
                type="button"
                onClick={onOpenAccount}
                title={userName?.trim() || (lang === 'ar' ? 'حسابي' : 'Account')}
                className="relative h-7 sm:h-8 px-1.5 sm:px-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300/80 shadow-xs text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 max-w-[115px] sm:max-w-[170px]"
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt=""
                    className="w-4.5 h-4.5 rounded-full object-cover shrink-0 border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCircle2 className="w-4 h-4 text-indigo-700 shrink-0" />
                )}
                <span className="truncate">
                  {userName?.trim() || (lang === 'ar' ? 'حسابي' : lang === 'en' ? 'Account' : 'Mon compte')}
                </span>
                {unreadInquiriesCount > 0 && (
                  <span className="px-1 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-extrabold leading-none shrink-0">
                    {unreadInquiriesCount > 9 ? '9+' : unreadInquiriesCount}
                  </span>
                )}
              </button>
            )}

            {/* 3) Compact Sign Out / Sign In box right in front of Account */}
            {isSignedIn ? (
              <button
                type="button"
                onClick={() => onSignOut?.()}
                className="h-7 sm:h-8 px-2 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300/90 hover:border-rose-300 text-[10.5px] sm:text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title={lang === 'ar' ? 'خروج' : lang === 'en' ? 'Sign out' : 'Déconnexion'}
              >
                <LogOut className="w-3 h-3 shrink-0" />
                <span>{lang === 'ar' ? 'خروج' : lang === 'en' ? 'Sign out' : 'Sortir'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSignIn?.()}
                className="h-7 sm:h-8 px-2 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-800 border border-slate-300 text-[10.5px] sm:text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3 h-3 shrink-0" />
                <span>{lang === 'ar' ? 'دخول' : lang === 'en' ? 'Sign in' : 'Entrer'}</span>
              </button>
            )}
          </div>

          {/* 5) Compact Language Selector (AR / FR / EN) */}
          <div className="relative shrink-0" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={langMenuOpen}
              aria-label={activeLangOption.full}
              title={activeLangOption.full}
              className="inline-flex items-center gap-0.5 h-7 sm:h-8 px-2 bg-white hover:bg-slate-50 text-slate-900 text-[11px] font-bold rounded-lg border border-indigo-600/50 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{activeLangOption.short}</span>
              <ChevronDown className="w-3 h-3 text-slate-700 shrink-0" />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label="Language"
                className="absolute end-0 mt-1 w-40 max-h-72 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-50"
              >
                {DISPLAY_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={activeDisplayLang === opt.code}
                    onClick={() => {
                      if (onChangeDisplayLang) {
                        onChangeDisplayLang(opt.code);
                      } else {
                        onChangeLang(opt.baseLang);
                      }
                      setLangMenuOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 text-xs flex items-center justify-between gap-2 text-start transition-colors cursor-pointer ${
                      activeDisplayLang === opt.code
                        ? 'bg-blue-50 text-blue-700 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span>{opt.full}</span>
                    <span className="text-[10px] font-bold text-slate-400">{opt.short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Reminders & Expandable Universal Search */}
        <div className="flex items-center gap-1.5 sm:gap-2 relative" dir="ltr">
          {/* Appointments & Reminders — shrinks to icon button when search expands */}
          <div
            className={`flex items-center bg-white border border-indigo-600/50 rounded-lg overflow-hidden h-8 transition-all duration-200 ${
              searchExpanded
                ? 'w-9 shrink-0'
                : 'flex-1 min-w-0 focus-within:ring-2 focus-within:ring-indigo-300'
            }`}
          >
            <button
              type="button"
              dir={inputDir}
              onClick={() => onOpenReminders()}
              title={t.remindersButton}
              className={`h-full flex items-center text-start text-[11px] sm:text-xs font-bold text-indigo-900 hover:bg-indigo-50 transition-colors cursor-pointer ${
                searchExpanded
                  ? 'w-full justify-center px-0 relative'
                  : 'flex-1 min-w-0 px-2 sm:px-2.5 justify-between gap-1.5'
              }`}
            >
              <span className="inline-flex items-center gap-1 min-w-0">
                <CalendarClock className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                {!searchExpanded && <span className="truncate">{t.remindersButton}</span>}
              </span>
              {pendingRemindersCount > 0 && !searchExpanded && (
                <span className="px-1.5 py-0.5 rounded-full bg-indigo-700 text-white text-[10px] font-bold leading-none shrink-0 font-mono tabular-nums">
                  {pendingRemindersCount}
                </span>
              )}
              {pendingRemindersCount > 0 && searchExpanded && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-indigo-700" />
              )}
            </button>

            {!searchExpanded && (
              <VoiceMicButton
                lang={lang}
                t={t}
                onTranscript={(text) => {
                  onOpenReminders(text);
                }}
                onError={onVoiceError}
                className="border-l border-slate-200 h-full"
              />
            )}
          </div>

          {/* Expandable Universal Search Bar */}
          <div
            ref={searchWrapRef}
            className={`relative min-w-0 transition-all duration-200 ${
              searchExpanded ? 'flex-[10] z-50' : 'flex-1'
            }`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitSearch();
                closeSearch();
              }}
              className={`w-full flex items-center bg-white rounded-lg overflow-hidden transition-all duration-200 ${
                searchExpanded
                  ? 'h-9.5 border-2 border-indigo-700 shadow-lg ring-2 ring-indigo-300/70'
                  : 'h-8 border border-blue-600/40 focus-within:ring-2 focus-within:ring-white/70'
              }`}
            >
              <span
                className="hidden md:inline-flex items-center gap-1 px-2 h-full bg-slate-100 border-r border-slate-200 text-[10.5px] font-bold text-slate-800 whitespace-nowrap shrink-0"
                dir={inputDir}
              >
                <Search className="w-3 h-3 shrink-0" />
                <span>{t.searchPostsLabel}</span>
              </span>

              <div className="relative flex-1 min-w-0 h-full flex items-center">
                <input
                  ref={searchInputRef}
                  type="search"
                  dir={inputDir}
                  value={searchTerm}
                  onFocus={() => setSearchExpanded(true)}
                  onClick={() => setSearchExpanded(true)}
                  onChange={(e) => {
                    onChangeSearchTerm(e.target.value);
                    if (!searchExpanded) setSearchExpanded(true);
                  }}
                  placeholder={
                    searchExpanded
                      ? lang === 'ar'
                        ? 'ابحث عن أي شيء بالصفحة: منشورات، أقسام، خدمات، شركات، إدارات...'
                        : lang === 'en'
                          ? 'Search everything: posts, categories, services, providers...'
                          : 'Chercher partout : annonces, rubriques, services, entreprises...'
                      : t.searchPostsPlaceholder
                  }
                  aria-label={t.searchPostsLabel}
                  className={`w-full h-full px-2.5 pe-7 bg-transparent outline-none text-slate-900 placeholder:text-slate-400 ${
                    searchExpanded ? 'text-xs sm:text-[13px]' : 'text-[11px] sm:text-xs'
                  }`}
                />
                {(searchTerm || searchExpanded) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchTerm) {
                        onChangeSearchTerm('');
                        searchInputRef.current?.focus();
                      } else {
                        closeSearch();
                      }
                    }}
                    aria-label={t.clearSearch}
                    className="absolute right-1 w-5.5 h-5.5 rounded flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <VoiceMicButton
                lang={lang}
                t={t}
                onTranscript={(text) => {
                  onChangeSearchTerm(text);
                  setSearchExpanded(true);
                  onSubmitSearch();
                }}
                onError={onVoiceError}
                className="border-l border-slate-200 h-full"
              />

              <button
                type="submit"
                aria-label={t.searchPostsLabel}
                className="h-full px-2.5 sm:px-3 bg-slate-900 hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Unified Search Results Panel (searches everything on the page) */}
            {searchExpanded && (
              <div
                dir={inputDir}
                className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-50 max-h-[70vh] flex flex-col"
              >
                <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-[10.5px] font-bold text-slate-600 shrink-0">
                  <span>
                    {query
                      ? lang === 'ar'
                        ? `نتائج البحث الشامل لـ «${searchTerm.trim()}»`
                        : lang === 'en'
                          ? `Search results for “${searchTerm.trim()}”`
                          : `Résultats pour « ${searchTerm.trim()} »`
                      : lang === 'ar'
                        ? 'بحث شامل في جميع خانات وصفحات التطبيق'
                        : lang === 'en'
                          ? 'Quick search across all sections'
                          : 'Recherche globale dans toutes les rubriques'}
                  </span>
                  <button
                    type="button"
                    onClick={closeSearch}
                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    {lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer'}
                  </button>
                </div>

                <div className="overflow-y-auto divide-y divide-slate-100">
                  {totalMatches === 0 && query && (
                    <div className="p-4 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        {lang === 'ar'
                          ? 'لا توجد نتائج مطابقة في الخانات الحالية.'
                          : lang === 'en'
                            ? 'No matching items found.'
                            : 'Aucun résultat trouvé.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onSubmitSearch();
                          closeSearch();
                        }}
                        className="h-7 px-3 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {lang === 'ar' ? 'تصفية المنشورات بهذا النص' : lang === 'en' ? 'Filter posts' : 'Filtrer les annonces'}
                      </button>
                    </div>
                  )}

                  {/* Services & Sections */}
                  {unifiedResults.actions.length > 0 && (
                    <div className="p-2">
                      <p className="px-1.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {lang === 'ar' ? 'الخدمات والخانات' : lang === 'en' ? 'Services & sections' : 'Services & sections'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {unifiedResults.actions.map((action) => {
                          const Icon = action.icon;
                          if (action.externalUrl) {
                            return (
                              <a
                                key={action.id}
                                href={action.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={closeSearch}
                                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 text-start transition-colors"
                              >
                                <Icon className={`w-4 h-4 shrink-0 ${action.iconClass}`} />
                                <div className="min-w-0 flex-1">
                                  <span className="block text-xs font-bold text-slate-900 truncate">
                                    {action.label}
                                  </span>
                                  <span className="block text-[10.5px] text-slate-500 truncate">
                                    {action.subtitle}
                                  </span>
                                </div>
                                <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                              </a>
                            );
                          }
                          return (
                            <button
                              key={action.id}
                              type="button"
                              onClick={() => {
                                closeSearch();
                                action.onRun();
                              }}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 text-start transition-colors cursor-pointer"
                            >
                              <Icon className={`w-4 h-4 shrink-0 ${action.iconClass}`} />
                              <div className="min-w-0 flex-1">
                                <span className="block text-xs font-bold text-slate-900 truncate">
                                  {action.label}
                                </span>
                                <span className="block text-[10.5px] text-slate-500 truncate">
                                  {action.subtitle}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Categories */}
                  {unifiedResults.categories.length > 0 && onSelectCategory && (
                    <div className="p-2">
                      <p className="px-1.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {lang === 'ar' ? 'الأقسام والفئات' : lang === 'en' ? 'Categories' : 'Catégories'}
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-1">
                        {unifiedResults.categories.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              onSelectCategory(cat.id);
                              closeSearch();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-800 hover:text-indigo-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Tag className="w-3 h-3 text-indigo-600 shrink-0" />
                            <span>{cat.label?.[lang] ?? cat.label?.fr ?? cat.id}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Mes Choix & Companies */}
                  {unifiedResults.addresses.length > 0 && (
                    <div className="p-2">
                      <p className="px-1.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {lang === 'ar' ? 'Mes Choix والشركات' : lang === 'en' ? 'Mes Choix & providers' : 'Mes Choix & entreprises'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {unifiedResults.addresses.map((addr) =>
                          addr.url ? (
                            <a
                              key={addr.id}
                              href={addr.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={closeSearch}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 text-start transition-colors"
                            >
                              <BookmarkCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="block text-xs font-bold text-slate-900 truncate">
                                  {addr.label}
                                </span>
                                <span className="block text-[10px] text-slate-500 truncate">
                                  {addr.group}
                                </span>
                              </div>
                              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                            </a>
                          ) : (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => {
                                closeSearch();
                                onOpenMyAddresses();
                              }}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-indigo-50 text-start transition-colors cursor-pointer"
                            >
                              <BookmarkCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="block text-xs font-bold text-slate-900 truncate">
                                  {addr.label}
                                </span>
                                <span className="block text-[10px] text-slate-500 truncate">
                                  {addr.group}
                                </span>
                              </div>
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* Matching Posts */}
                  {unifiedResults.posts.length > 0 && (
                    <div className="p-2">
                      <p className="px-1.5 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {lang === 'ar' ? 'المنشورات والإعلانات' : lang === 'en' ? 'Posts & listings' : 'Annonces & publications'}
                      </p>
                      <div className="space-y-1">
                        {unifiedResults.posts.map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => {
                              onChangeSearchTerm(post.title || searchTerm);
                              onSubmitSearch();
                              closeSearch();
                            }}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-blue-50 text-start transition-colors cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="block text-xs font-bold text-slate-900 truncate">
                                {post.title || post.description?.slice(0, 60)}
                              </span>
                              <span className="block text-[10px] text-slate-500 truncate">
                                {[post.authorName, post.neighborhood].filter(Boolean).join(' · ')}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      onSubmitSearch();
                      closeSearch();
                    }}
                    className="w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 border-t border-indigo-100 text-xs font-bold text-indigo-800 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? `إظهار كل المنشورات المطابقة لـ «${searchTerm.trim()}»`
                        : lang === 'en'
                          ? `Show all posts matching “${searchTerm.trim()}”`
                          : `Afficher toutes les annonces pour « ${searchTerm.trim()} »`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Guard Control attached right beside Quick Services + Mes Choix + Location + Emergency + PWA */}
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="flex items-center justify-between gap-1 sm:gap-1.5 flex-nowrap min-w-0"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-nowrap min-w-0 w-full justify-start sm:justify-end">
            <HeaderGuardControl lang={lang} />

            {/* The Unified "الخدمات" (Services) Button */}
            <button
              type="button"
              onClick={onOpenServices}
              title={t.servicesDrawerSubtitle}
              aria-label={t.servicesButton}
              className="h-7 px-1.5 sm:px-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-white text-[10px] sm:text-xs font-bold inline-flex items-center gap-1 shadow-sm border border-slate-700/60 transition-all cursor-pointer group whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 group-hover:rotate-12 transition-transform shrink-0" />
              <span>{t.servicesButton}</span>
              <span className="px-1 py-0.2 rounded text-[9px] font-extrabold bg-amber-400 text-slate-950 hidden md:inline">
                +12
              </span>
            </button>

            {/* Compact "Mes Choix" button right beside Services */}
            <button
              type="button"
              onClick={onOpenMyAddresses}
              title={
                lang === 'ar'
                  ? 'Mes Choix — شركاتي وخدماتي'
                  : lang === 'en'
                    ? 'Mes Choix — saved providers'
                    : 'Mes Choix — mes entreprises et services'
              }
              aria-label="Mes Choix"
              className="h-7 px-1.5 sm:px-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[9.5px] sm:text-[11px] font-bold inline-flex items-center gap-1 shadow-sm border border-indigo-900/40 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookmarkCheck className="w-3 h-3 text-indigo-100 shrink-0" />
              <span>Mes Choix</span>
            </button>

            {/* Country / Location Selector */}
            {onToggleLocationDrawer && location && (
              <button
                type="button"
                data-location-drawer-trigger="true"
                onClick={() => onToggleLocationDrawer()}
                aria-expanded={locationDrawerOpen}
                title={countryDisplayLabel}
                aria-label={countryDisplayLabel}
                className="h-7 inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 bg-blue-700 hover:bg-blue-800 text-white text-[9.5px] sm:text-[11px] font-bold rounded-lg border border-blue-900/40 shadow-xs transition-colors whitespace-nowrap shrink min-w-0 cursor-pointer max-w-[88px] sm:max-w-[160px]"
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{countryDisplayLabel}</span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 transition-transform ${
                    locationDrawerOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            {/* Quick Emergency Aid */}
            <button
              type="button"
              onClick={onOpenEmergency}
              title={t.emergencyTitle}
              aria-label={t.emergencyTitle}
              className="h-7 inline-flex items-center gap-1 px-1.5 sm:px-2 bg-red-600 hover:bg-red-700 text-white text-[10.5px] sm:text-[11px] font-bold rounded-lg border border-red-800/30 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Siren className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden md:inline">{t.emergencyButton}</span>
            </button>

            <PWAInstallButton lang={lang} />
          </div>
        </div>
      </div>
    </header>
  );
}
