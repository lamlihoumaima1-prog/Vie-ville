import { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  Eye,
  Film,
  Loader2,
  Mail,
  MapPin,
  Route,
  Search,
  SquarePen,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_CITIES_VALUE,
  ALL_NEIGHBORHOODS_VALUE,
  ALL_REGIONS_VALUE,
  type CategoryDefinition,
  type EntryMode,
  type FilterCategoryId,
  type Language,
  type LocationSelection,
} from '../types';
import { CategoryIcon } from './CategoryIcon';
import {
  getCitiesForRegion,
  getNeighborhoodsForCity,
  getRegionsForCountry,
} from '../data/locations';
import {
  fetchAllCitiesForCountryLive,
  fetchAllCountries,
  fetchCitiesForRegionLive,
  fetchNeighborhoodsForCityLive,
  fetchRegionsForCountryLive,
  formatCountryOptionLabel,
  formatRegionOptionLabel,
  getInitialCountries,
  lookupCitiesByPostalCode,
  lookupPostalCodesByCity,
  searchNeighborhoodsLive,
  type GeoCityOption,
  type GeoCountryOption,
  type GeoPostalMatch,
  type GeoRegionOption,
} from '../data/geoService';
import type { Translations } from '../data/i18n';

interface LocationBarProps {
  t: Translations;
  lang: Language;
  location: LocationSelection;
  onChangeLocation: (next: LocationSelection) => void;
  onOpenReels: () => void;
  isReelsActive?: boolean;
  pageMode: 'browse' | 'publish';
  publishRole?: EntryMode | null;
  categoriesOpen: boolean;
  onOpenBrowseMode: () => void;
  civilCategories: CategoryDefinition[];
  proCategories: CategoryDefinition[];
  onSelectPublishCategory: (role: EntryMode, category: FilterCategoryId) => void;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  onOpenAccount?: () => void;
  userName?: string;
  unreadInquiriesCount?: number;
}

const SEARCH_HOOD_SENTINEL = '__search_neighborhood__';

export function LocationBar({
  t,
  lang,
  location,
  onChangeLocation,
  onOpenReels,
  isReelsActive = false,
  pageMode,
  publishRole = null,
  categoriesOpen,
  onOpenBrowseMode,
  civilCategories,
  proCategories,
  onSelectPublishCategory,
  drawerOpen,
  onDrawerOpenChange,
}: LocationBarProps) {
  const [countries, setCountries] = useState<GeoCountryOption[]>(() => getInitialCountries());
  const [regions, setRegions] = useState<GeoRegionOption[]>(() =>
    getRegionsForCountry(location.country).map((r) => ({ name: r.name }))
  );
  const [cities, setCities] = useState<GeoCityOption[]>(() =>
    getCitiesForRegion(location.country, location.region).map((c) => ({ name: c.name }))
  );
  const [neighborhoods, setNeighborhoods] = useState<string[]>(() =>
    getNeighborhoodsForCity(location.country, location.region, location.city)
  );

  const [loadingRegions, setLoadingRegions] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingHoods, setLoadingHoods] = useState(false);

  const [showStreetInput, setShowStreetInput] = useState(false);
  const [streetDraft, setStreetDraft] = useState(location.street ?? '');

  const [showPostalInput, setShowPostalInput] = useState(false);
  const [postalSearchMode, setPostalSearchMode] = useState<'code' | 'city'>('code');
  const [postalDraft, setPostalDraft] = useState(location.postalCode ?? '');
  const [postalMatches, setPostalMatches] = useState<GeoPostalMatch[]>([]);
  const [loadingPostal, setLoadingPostal] = useState(false);
  const [postalLookedUp, setPostalLookedUp] = useState(false);

  const [showHoodSearch, setShowHoodSearch] = useState(false);
  const [hoodQuery, setHoodQuery] = useState('');
  const [hoodResults, setHoodResults] = useState<string[]>([]);
  const [searchingHoods, setSearchingHoods] = useState(false);

  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);
  const showVerticalFranceDrawer =
    drawerOpen !== undefined ? drawerOpen : internalDrawerOpen;
  const setShowVerticalFranceDrawer = (
    next: boolean | ((prev: boolean) => boolean)
  ) => {
    const resolved =
      typeof next === 'function' ? next(showVerticalFranceDrawer) : next;
    if (onDrawerOpenChange) {
      onDrawerOpenChange(resolved);
    } else {
      setInternalDrawerOpen(resolved);
    }
  };
  const verticalDrawerRef = useRef<HTMLDivElement | null>(null);
  const [showPublishMenu, setShowPublishMenu] = useState(false);
  const [activePublishMenuRole, setActivePublishMenuRole] = useState<EntryMode | null>(null);
  const [showVideoRolePrompt, setShowVideoRolePrompt] = useState(false);
  const publishMenuRef = useRef<HTMLDivElement | null>(null);

  // 1. Load all countries worldwide
  useEffect(() => {
    let active = true;
    fetchAllCountries(lang).then((list) => {
      if (active) setCountries(list);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  // 2. Load real regions/departments whenever country changes
  useEffect(() => {
    let active = true;
    setLoadingRegions(true);
    const curated = getRegionsForCountry(location.country).map((r) => ({ name: r.name }));
    setRegions(curated);

    fetchRegionsForCountryLive(location.country)
      .then((list) => {
        if (!active) return;
        setRegions(list);
      })
      .finally(() => {
        if (active) setLoadingRegions(false);
      });

    return () => {
      active = false;
    };
  }, [location.country]);

  // 3. Load real cities/communes whenever country or region changes
  useEffect(() => {
    let active = true;
    if (!location.region) {
      setCities([]);
      return;
    }
    setLoadingCities(true);
    if (location.region === ALL_REGIONS_VALUE) {
      fetchAllCitiesForCountryLive(location.country)
        .then((list) => {
          if (active) setCities(list);
        })
        .finally(() => {
          if (active) setLoadingCities(false);
        });
      return () => {
        active = false;
      };
    }

    const curated = getCitiesForRegion(location.country, location.region).map((c) => ({
      name: c.name,
    }));
    setCities(curated);

    const matchedRegion = regions.find((r) => r.name === location.region);
    fetchCitiesForRegionLive(location.country, location.region, matchedRegion?.code)
      .then((list) => {
        if (!active) return;
        setCities(list);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [location.country, location.region, regions]);

  // 4. Load real neighborhoods/districts whenever country, region, or city changes
  useEffect(() => {
    let active = true;
    if (!location.city || location.city === ALL_CITIES_VALUE) {
      setNeighborhoods([]);
      setLoadingHoods(false);
      return;
    }
    setLoadingHoods(true);
    const curated = getNeighborhoodsForCity(location.country, location.region, location.city);
    setNeighborhoods(curated);

    fetchNeighborhoodsForCityLive(location.country, location.region, location.city)
      .then((list) => {
        if (!active) return;
        setNeighborhoods(list);
      })
      .finally(() => {
        if (active) setLoadingHoods(false);
      });

    return () => {
      active = false;
    };
  }, [location.country, location.region, location.city]);

  // Debounced live neighborhood autocomplete when searching inside a city
  useEffect(() => {
    if (!showHoodSearch) return;
    const trimmed = hoodQuery.trim();
    if (trimmed.length < 2) {
      setHoodResults([]);
      setSearchingHoods(false);
      return;
    }
    let active = true;
    setSearchingHoods(true);
    const timer = window.setTimeout(() => {
      searchNeighborhoodsLive(location.country, location.city, trimmed)
        .then((res) => {
          if (active) setHoodResults(res);
        })
        .finally(() => {
          if (active) setSearchingHoods(false);
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showHoodSearch, hoodQuery, location.country, location.city]);

  // Determine whether the current postal drawer query searches by city name or postal code number
  const trimmedPostalDraft = postalDraft.trim();
  const draftHasLetters = /\p{L}/u.test(trimmedPostalDraft);
  const draftHasDigits = /\d/.test(trimmedPostalDraft);
  const effectiveCitySearch =
    postalSearchMode === 'city' || (draftHasLetters && !draftHasDigits);

  // Debounced live lookup: postal code -> city/region OR city name -> postal code(s)
  useEffect(() => {
    if (!showPostalInput && !showVerticalFranceDrawer) return;
    const minLen = effectiveCitySearch ? 2 : 4;
    const lookupValue = effectiveCitySearch
      ? trimmedPostalDraft
      : trimmedPostalDraft.replace(/\s+/g, '');
    if (lookupValue.length < minLen) {
      setPostalMatches([]);
      setPostalLookedUp(false);
      setLoadingPostal(false);
      return;
    }
    let active = true;
    setLoadingPostal(true);
    setPostalLookedUp(false);
    const timer = window.setTimeout(() => {
      const promise = effectiveCitySearch
        ? lookupPostalCodesByCity(location.country, lookupValue)
        : lookupCitiesByPostalCode(location.country, lookupValue);
      promise
        .then((res) => {
          if (!active) return;
          setPostalMatches(res);
          setPostalLookedUp(true);
        })
        .finally(() => {
          if (active) setLoadingPostal(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showPostalInput, showVerticalFranceDrawer, trimmedPostalDraft, effectiveCitySearch, location.country]);

  const hasCurrentCountry = countries.some((c) => c.name === location.country);
  const hasCurrentRegion =
    location.region === ALL_REGIONS_VALUE || regions.some((r) => r.name === location.region);
  const hasCurrentCity =
    location.city === ALL_CITIES_VALUE || cities.some((c) => c.name === location.city);
  const hasCurrentNeighborhood =
    location.neighborhood === ALL_NEIGHBORHOODS_VALUE ||
    neighborhoods.includes(location.neighborhood);

  const handleCountryChange = async (country: string) => {
    setShowHoodSearch(false);
    setHoodQuery('');
    setStreetDraft('');

    const localRegions = getRegionsForCountry(country);
    if (localRegions.length > 0) {
      const firstRegion = localRegions[0].name;
      const firstCity = localRegions[0].cities[0]?.name ?? '';
      onChangeLocation({
        country,
        region: firstRegion,
        city: firstCity,
        neighborhood: ALL_NEIGHBORHOODS_VALUE,
        street: '',
      });
      return;
    }

    onChangeLocation({
      country,
      region: '',
      city: '',
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
    });

    const nextRegions = await fetchRegionsForCountryLive(country);
    const firstRegion = nextRegions[0];
    if (!firstRegion) return;
    const nextCities = await fetchCitiesForRegionLive(country, firstRegion.name, firstRegion.code);
    onChangeLocation({
      country,
      region: firstRegion.name,
      city: nextCities[0]?.name ?? '',
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
    });
  };

  const handleRegionChange = async (region: string) => {
    setShowHoodSearch(false);
    setHoodQuery('');
    setStreetDraft('');

    if (region === ALL_REGIONS_VALUE) {
      onChangeLocation({
        country: location.country,
        region: ALL_REGIONS_VALUE,
        city: ALL_CITIES_VALUE,
        neighborhood: ALL_NEIGHBORHOODS_VALUE,
        street: '',
      });
      return;
    }

    const localCities = getCitiesForRegion(location.country, region);
    if (localCities.length > 0) {
      onChangeLocation({
        country: location.country,
        region,
        city: localCities[0].name,
        neighborhood: ALL_NEIGHBORHOODS_VALUE,
        street: '',
      });
      return;
    }

    onChangeLocation({
      country: location.country,
      region,
      city: '',
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
    });

    const matched = regions.find((r) => r.name === region);
    const nextCities = await fetchCitiesForRegionLive(location.country, region, matched?.code);
    onChangeLocation({
      country: location.country,
      region,
      city: nextCities[0]?.name ?? '',
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
    });
  };

  const handleCityChange = (city: string) => {
    setShowHoodSearch(false);
    setHoodQuery('');
    setStreetDraft('');
    onChangeLocation({
      country: location.country,
      region: location.region,
      city,
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
    });
  };

  const handleNeighborhoodChange = (value: string) => {
    if (value === SEARCH_HOOD_SENTINEL) {
      setShowStreetInput(false);
      setHoodQuery('');
      setHoodResults([]);
      setShowHoodSearch(true);
      return;
    }
    setShowHoodSearch(false);
    onChangeLocation({
      ...location,
      neighborhood: value,
    });
  };

  const handlePickSearchedHood = (hoodName: string) => {
    const clean = hoodName.trim();
    if (!clean) return;
    if (!neighborhoods.includes(clean)) {
      setNeighborhoods((prev) => [clean, ...prev]);
    }
    onChangeLocation({
      ...location,
      neighborhood: clean,
    });
    setShowHoodSearch(false);
    setHoodQuery('');
    setHoodResults([]);
  };

  const handleApplyStreet = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeLocation({
      ...location,
      street: streetDraft.trim(),
    });
    setShowStreetInput(false);
  };

  const applyPostalMatch = (match: GeoPostalMatch) => {
    onChangeLocation({
      country: location.country,
      region: match.region,
      city: match.city,
      neighborhood: ALL_NEIGHBORHOODS_VALUE,
      street: '',
      postalCode: match.postcode,
    });
    setPostalDraft(match.postcode);
    setStreetDraft('');
    setShowPostalInput(false);
    setPostalMatches([]);
    setPostalLookedUp(false);
  };

  const handleApplyPostal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postalDraft.trim();
    if (!cleaned) {
      handleClearPostal();
      return;
    }

    let matches = postalMatches;
    const lookupValue = effectiveCitySearch ? cleaned : cleaned.replace(/\s+/g, '');
    const minLen = effectiveCitySearch ? 2 : 3;
    if (!postalLookedUp && lookupValue.length >= minLen) {
      setLoadingPostal(true);
      try {
        matches = effectiveCitySearch
          ? await lookupPostalCodesByCity(location.country, lookupValue)
          : await lookupCitiesByPostalCode(location.country, lookupValue);
        setPostalMatches(matches);
        setPostalLookedUp(true);
      } finally {
        setLoadingPostal(false);
      }
    }

    if (matches.length === 1) {
      applyPostalMatch(matches[0]);
      return;
    }
    if (matches.length > 1) {
      // Keep drawer open so user can pick the exact city / postal code directly.
      if (!effectiveCitySearch) {
        const sharedRegion = matches.every((m) => m.region === matches[0].region)
          ? matches[0].region
          : location.region;
        onChangeLocation({
          ...location,
          region: sharedRegion,
          postalCode: cleaned,
        });
      }
      return;
    }

    // Never overwrite postalCode with a plain city name when no match was found
    if (effectiveCitySearch) {
      return;
    }

    onChangeLocation({
      ...location,
      postalCode: cleaned,
    });
    setShowPostalInput(false);
  };

  const handleClearPostal = () => {
    setPostalDraft('');
    setPostalMatches([]);
    setPostalLookedUp(false);
    onChangeLocation({
      ...location,
      postalCode: '',
    });
    setShowPostalInput(false);
  };

  const activeStreet = location.street?.trim() ?? '';
  const activePostal = location.postalCode?.trim() ?? '';
  const suggestedPostcode = cities.find((c) => c.name === location.city)?.postcode;

  useEffect(() => {
    if (!showVerticalFranceDrawer) return;
    setShowPublishMenu(false);
    setPostalDraft(location.postalCode ?? '');
    setStreetDraft(location.street ?? '');
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-location-drawer-trigger="true"]')) {
        return;
      }
      if (verticalDrawerRef.current && !verticalDrawerRef.current.contains(target)) {
        setShowVerticalFranceDrawer(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowVerticalFranceDrawer(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showVerticalFranceDrawer]);

  useEffect(() => {
    if (!showPublishMenu) {
      setActivePublishMenuRole(null);
      return;
    }
    const handleOutside = (e: MouseEvent) => {
      if (publishMenuRef.current && !publishMenuRef.current.contains(e.target as Node)) {
        setShowPublishMenu(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPublishMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showPublishMenu]);

  return (
    <section className="bg-marble-blue border-b border-blue-300 relative" ref={verticalDrawerRef}>
      <div className="max-w-[1440px] mx-auto px-1.5 sm:px-2.5 lg:px-4 py-1">
        {/* Horizontal Bar: Video · View Posts · Publish Post */}
        <div className="flex items-center gap-1 sm:gap-1.5 w-full" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          {/* 1. Video / Reel Button */}
          <button
            type="button"
            onClick={() => {
              setShowPublishMenu(false);
              onOpenReels();
            }}
            title={t.reelHeaderTitle}
            aria-label={t.reelHeaderTitle}
            aria-pressed={isReelsActive}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 h-7 bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-[10px] sm:text-[11px] font-bold rounded-md border border-fuchsia-800/40 shadow-xs transition-all cursor-pointer ${
              isReelsActive ? 'ring-2 ring-fuchsia-900/35' : ''
            }`}
          >
            <Film className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">{t.reelHeaderButton}</span>
          </button>

          {/* 3. View Posts Button */}
          <button
            type="button"
            onClick={() => {
              setShowPublishMenu(false);
              onOpenBrowseMode();
            }}
            title={t.viewPostsHint}
            aria-pressed={pageMode === 'browse' && categoriesOpen}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 h-7 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] sm:text-[11px] font-bold rounded-md border border-emerald-800/40 shadow-xs transition-all cursor-pointer ${
              pageMode === 'browse' && categoriesOpen ? 'ring-2 ring-emerald-900/35' : 'opacity-95 hover:opacity-100'
            }`}
          >
            <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">{t.viewPostsTab}</span>
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform hidden sm:inline ${
                pageMode === 'browse' && categoriesOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* 4. Publish Post Button + Attached Square Boxes directly underneath */}
          <div className="relative flex-1 min-w-0" ref={publishMenuRef}>
            <button
              type="button"
              onClick={() => {
                setShowVerticalFranceDrawer(false);
                setShowPublishMenu((prev) => !prev);
              }}
              title={t.publishPostHint}
              aria-expanded={showPublishMenu}
              aria-haspopup="menu"
              className={`w-full inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 h-7 text-white text-[10px] sm:text-[11px] font-bold border shadow-xs transition-all cursor-pointer ${
                showPublishMenu ? 'rounded-t-md rounded-b-none' : 'rounded-md'
              } ${
                pageMode === 'publish' && publishRole === 'pro'
                  ? 'bg-red-600 hover:bg-red-700 border-red-800/40'
                  : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-800/40'
              } ${
                (pageMode === 'publish' && categoriesOpen) || showPublishMenu
                  ? 'ring-2 ring-indigo-950/35'
                  : 'opacity-95 hover:opacity-100'
              }`}
            >
              <SquarePen className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{t.publishPostTab}</span>
              <ChevronDown
                className={`w-3 h-3 shrink-0 transition-transform hidden sm:inline ${
                  showPublishMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showPublishMenu && (
              <div
                role="menu"
                className={`absolute top-full end-0 mt-0 z-50 w-[264px] sm:w-[300px] max-w-[calc(100vw-1rem)] bg-white border-2 rounded-b-xl rounded-ss-xl shadow-2xl overflow-hidden transition-colors ${
                  activePublishMenuRole === 'pro'
                    ? 'border-red-600'
                    : activePublishMenuRole === 'civil'
                      ? 'border-blue-600'
                      : 'border-indigo-600'
                }`}
              >
                {/* Row 1: Attached square boxes (Annonce Particulier | Annonce Professionnel) */}
                <div className="grid grid-cols-2 divide-x divide-slate-200 rtl:divide-x-reverse">
                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={activePublishMenuRole === 'civil'}
                    onClick={() => {
                      setShowVideoRolePrompt(false);
                      setActivePublishMenuRole((prev) => (prev === 'civil' ? null : 'civil'));
                    }}
                    className={`min-h-[86px] p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer group ${
                      activePublishMenuRole === 'civil'
                        ? 'bg-blue-600 text-white'
                        : 'bg-blue-50 hover:bg-blue-600 text-blue-950 hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs transition-colors ${
                        activePublishMenuRole === 'civil'
                          ? 'bg-white text-blue-700'
                          : 'bg-blue-600 text-white group-hover:bg-white group-hover:text-blue-700'
                      }`}
                    >
                      <Users className="w-4.5 h-4.5" />
                    </span>
                    <span className="text-[11px] sm:text-xs font-extrabold leading-tight">
                      {lang === 'ar'
                        ? 'إعلان بارتيكلي'
                        : lang === 'en'
                          ? 'Private Ad'
                          : 'Annonce Particulier'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        activePublishMenuRole === 'civil' ? 'rotate-180 text-white' : 'opacity-60'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={activePublishMenuRole === 'pro'}
                    onClick={() => {
                      setShowVideoRolePrompt(false);
                      setActivePublishMenuRole((prev) => (prev === 'pro' ? null : 'pro'));
                    }}
                    className={`min-h-[86px] p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer group ${
                      activePublishMenuRole === 'pro'
                        ? 'bg-red-600 text-white'
                        : 'bg-red-50 hover:bg-red-600 text-red-950 hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs transition-colors ${
                        activePublishMenuRole === 'pro'
                          ? 'bg-white text-red-700'
                          : 'bg-red-600 text-white group-hover:bg-white group-hover:text-red-700'
                      }`}
                    >
                      <Briefcase className="w-4.5 h-4.5" />
                    </span>
                    <span className="text-[11px] sm:text-xs font-extrabold leading-tight">
                      {lang === 'ar'
                        ? 'إعلان بروفيسيونال'
                        : lang === 'en'
                          ? 'Professional Ad'
                          : 'Annonce Professionnel'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        activePublishMenuRole === 'pro' ? 'rotate-180 text-white' : 'opacity-60'
                      }`}
                    />
                  </button>
                </div>

                {/* Row 1b: Dedicated Publish Video button — asks Particulier vs Professionnel */}
                <div className="border-t border-slate-200 p-1.5 bg-fuchsia-50/70 space-y-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={showVideoRolePrompt}
                    onClick={() => {
                      setActivePublishMenuRole(null);
                      setShowVideoRolePrompt((prev) => !prev);
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                  >
                    <Film className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'نشر فيديو'
                        : lang === 'en'
                          ? 'Publish Video'
                          : 'Publier une vidéo'}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showVideoRolePrompt ? 'rotate-180' : 'opacity-80'
                      }`}
                    />
                  </button>

                  {showVideoRolePrompt && (
                    <div className="rounded-lg border border-fuchsia-200 bg-white p-2 space-y-1.5">
                      <div className="text-[11px] font-bold text-center text-slate-700">
                        {lang === 'ar'
                          ? 'هل النشر بارتيكلي أم بروفيسيونال؟'
                          : lang === 'en'
                            ? 'Publish as Private or Professional?'
                            : 'Publier en Particulier ou Professionnel ?'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowVideoRolePrompt(false);
                            setShowPublishMenu(false);
                            setActivePublishMenuRole(null);
                            onSelectPublishCategory('civil', 'reels');
                          }}
                          className="h-9 px-2 rounded-lg bg-blue-50 hover:bg-blue-600 border border-blue-200 text-blue-900 hover:text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {lang === 'ar'
                              ? 'بارتيكلي'
                              : lang === 'en'
                                ? 'Private'
                                : 'Particulier'}
                          </span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowVideoRolePrompt(false);
                            setShowPublishMenu(false);
                            setActivePublishMenuRole(null);
                            onSelectPublishCategory('pro', 'reels');
                          }}
                          className="h-9 px-2 rounded-lg bg-red-50 hover:bg-red-600 border border-red-200 text-red-900 hover:text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Briefcase className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {lang === 'ar'
                              ? 'بروفيسيونال'
                              : lang === 'en'
                                ? 'Pro'
                                : 'Professionnel'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 2: Field / Category list revealed directly underneath the chosen Annonce box */}
                {activePublishMenuRole && (
                  <div className="border-t-2 border-slate-200 bg-white">
                    <div
                      className={`px-3 py-1.5 text-[11px] font-bold flex items-center justify-between ${
                        activePublishMenuRole === 'pro'
                          ? 'bg-red-50 text-red-900'
                          : 'bg-blue-50 text-blue-900'
                      }`}
                    >
                      <span>
                        {lang === 'ar'
                          ? 'اختر نوع المجال'
                          : lang === 'en'
                            ? 'Choose category'
                            : 'Choisir le domaine'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePublishMenuRole(null)}
                        aria-label={t.closeForm}
                        className="p-0.5 rounded hover:bg-black/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="max-h-[55vh] overflow-y-auto overscroll-contain p-1.5 space-y-1">
                      {(activePublishMenuRole === 'pro' ? proCategories : civilCategories)
                        .filter((cat) => cat.id !== 'all')
                        .map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              const role = activePublishMenuRole;
                              setShowPublishMenu(false);
                              setActivePublishMenuRole(null);
                              onSelectPublishCategory(role, cat.id);
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start border border-transparent transition-colors cursor-pointer ${
                              activePublishMenuRole === 'pro'
                                ? 'hover:bg-red-50 hover:border-red-200 text-slate-900'
                                : 'hover:bg-blue-50 hover:border-blue-200 text-slate-900'
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cat.softBgClass} ${cat.iconColorClass}`}
                            >
                              <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-bold leading-tight truncate">
                                {cat.label[lang]}
                              </span>
                              <span className="block text-[10.5px] text-slate-500 leading-tight truncate mt-0.5">
                                {cat.hint[lang]}
                              </span>
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Vertical Drawer: Country -> Region -> City -> Postal Code -> Neighborhood -> Street */}
      {showVerticalFranceDrawer && (
        <div
          className="absolute end-2 top-full mt-1 w-80 max-w-[calc(100vw-1rem)] max-h-[80vh] overflow-y-auto overscroll-contain bg-white border border-blue-200 rounded-xl shadow-2xl p-3 z-50 space-y-2.5"
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span>{t.toggleLocationVertical}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowVerticalFranceDrawer(false)}
              className="w-6 h-6 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              aria-label={t.closeForm}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 1. Pays / Country */}
          <div className="space-y-1">
            <label className="block text-[10.5px] font-semibold text-slate-600">
              {t.countryLabel}
            </label>
            <select
              value={location.country}
              onChange={(e) => void handleCountryChange(e.target.value)}
              className="w-full h-8 px-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 cursor-pointer"
            >
              {!hasCurrentCountry && (
                <option value={location.country}>{location.country}</option>
              )}
              {countries.map((c) => (
                <option key={`${c.iso2}_${c.name}`} value={c.name}>
                  {formatCountryOptionLabel(c, lang)}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Région / Département */}
          <div className="space-y-1">
            <label className="block text-[10.5px] font-semibold text-slate-600">
              {t.regionLabel}
            </label>
            <select
              value={location.region}
              onChange={(e) => void handleRegionChange(e.target.value)}
              className="w-full h-8 px-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 cursor-pointer truncate"
            >
              <option value={ALL_REGIONS_VALUE}>{t.allRegions}</option>
              {loadingRegions && regions.length === 0 && (
                <option value="" disabled>
                  {t.geoLoading}
                </option>
              )}
              {!hasCurrentRegion && location.region && (
                <option value={location.region}>{location.region}</option>
              )}
              {regions.map((r) => (
                <option key={r.name} value={r.name}>
                  {formatRegionOptionLabel(r)}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Ville / Commune */}
          <div className="space-y-1">
            <label className="block text-[10.5px] font-semibold text-slate-600">
              {t.cityLabel}
            </label>
            <select
              value={location.city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full h-8 px-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 cursor-pointer truncate"
            >
              <option value={ALL_CITIES_VALUE}>{t.allCities}</option>
              {loadingCities && cities.length === 0 && (
                <option value="" disabled>
                  {t.geoLoading}
                </option>
              )}
              {!hasCurrentCity && location.city && (
                <option value={location.city}>{location.city}</option>
              )}
              {cities.map((city) => (
                <option key={`${city.code ?? ''}_${city.name}`} value={city.name}>
                  {city.postcode ? `${city.name} (${city.postcode})` : city.name}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Code postal (Numéro ou Nom de ville) */}
          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between gap-1">
              <label className="text-[10.5px] font-semibold text-slate-600 flex items-center gap-1">
                <Mail className="w-3 h-3 text-blue-600 shrink-0" />
                <span>{t.postalCodeLabel}</span>
              </label>
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setPostalSearchMode('code');
                    setPostalMatches([]);
                    setPostalLookedUp(false);
                    setPostalDraft(location.postalCode ?? '');
                  }}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                    postalSearchMode === 'code'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.postalModeCode}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPostalSearchMode('city');
                    setPostalMatches([]);
                    setPostalLookedUp(false);
                    setPostalDraft('');
                  }}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                    postalSearchMode === 'city'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.postalModeCity}
                </button>
              </div>
            </div>

            <form onSubmit={(e) => void handleApplyPostal(e)} className="flex items-center gap-1">
              <input
                type="text"
                inputMode="text"
                value={postalDraft}
                onChange={(e) => setPostalDraft(e.target.value)}
                maxLength={postalSearchMode === 'city' ? 60 : 40}
                placeholder={
                  postalSearchMode === 'city'
                    ? t.postalCityPlaceholder
                    : suggestedPostcode || t.postalCodePlaceholder
                }
                className={`flex-1 min-w-0 h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none ${
                  effectiveCitySearch ? '' : 'font-mono tabular-nums'
                }`}
              />
              {loadingPostal && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />}
              <button
                type="submit"
                className="h-8 px-2.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 shrink-0 cursor-pointer"
              >
                {t.customPlaceApply}
              </button>
            </form>

            {postalMatches.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10.5px] font-semibold text-slate-600">
                  {effectiveCitySearch ? t.postalPickPostal : t.postalPickCity}
                </div>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto overscroll-contain">
                  {postalMatches.map((m) => (
                    <button
                      key={`${m.postcode}_${m.region}_${m.city}`}
                      type="button"
                      onClick={() => applyPostalMatch(m)}
                      className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-900 transition-colors cursor-pointer"
                    >
                      <span className="px-1 py-0.5 rounded bg-blue-600 text-white font-mono tabular-nums text-[10px] leading-none shrink-0">
                        {m.postcode}
                      </span>
                      <span>{m.city}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {postalLookedUp && !loadingPostal && postalMatches.length === 0 && (
              <p className="text-[10.5px] text-slate-500">
                {effectiveCitySearch ? t.postalCityNoMatch : t.postalNoMatch}
              </p>
            )}
          </div>

          {/* 5. Quartier / Neighborhood */}
          <div className="space-y-1 pt-1 border-t border-slate-100">
            <label className="block text-[10.5px] font-semibold text-slate-600">
              {t.neighborhoodLabel}
            </label>
            <select
              value={showHoodSearch ? SEARCH_HOOD_SENTINEL : location.neighborhood}
              onChange={(e) => handleNeighborhoodChange(e.target.value)}
              className="w-full h-8 px-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 cursor-pointer truncate"
            >
              <option value={ALL_NEIGHBORHOODS_VALUE}>{t.allNeighborhoods}</option>
              {!hasCurrentNeighborhood && location.neighborhood && (
                <option value={location.neighborhood}>{location.neighborhood}</option>
              )}
              {neighborhoods.map((hood) => (
                <option key={hood} value={hood}>
                  {hood}
                </option>
              ))}
              <option value={SEARCH_HOOD_SENTINEL}>{t.searchNeighborhoodOption}</option>
            </select>

            {showHoodSearch && (
              <div className="pt-1.5 space-y-1.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (hoodQuery.trim()) handlePickSearchedHood(hoodQuery);
                  }}
                  className="flex items-center gap-1"
                >
                  <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <input
                    type="text"
                    value={hoodQuery}
                    onChange={(e) => setHoodQuery(e.target.value)}
                    maxLength={80}
                    placeholder={`${t.searchNeighborhoodPlaceholder} (${location.city})`}
                    autoFocus
                    className="flex-1 min-w-0 h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
                  />
                  {searchingHoods && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                  )}
                  <button
                    type="submit"
                    disabled={!hoodQuery.trim()}
                    className="h-8 px-2.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    {t.customPlaceApply}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHoodQuery('');
                      setHoodResults([]);
                      setShowHoodSearch(false);
                    }}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label={t.closeForm}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>

                {hoodResults.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {hoodResults.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => handlePickSearchedHood(name)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-semibold text-blue-800 transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 6. Rue / Boulevard */}
          <div className="space-y-1 pt-1 border-t border-slate-100">
            <label className="text-[10.5px] font-semibold text-slate-600 flex items-center gap-1">
              <Route className="w-3 h-3 text-blue-600 shrink-0" />
              <span>{t.customPlaceToggle}</span>
            </label>
            <form onSubmit={handleApplyStreet} className="flex items-center gap-1">
              <input
                type="text"
                value={streetDraft}
                onChange={(e) => setStreetDraft(e.target.value)}
                maxLength={140}
                placeholder={t.customPlaceTitle}
                className="flex-1 min-w-0 h-8 px-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
              />
              <button
                type="submit"
                className="h-8 px-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                {t.customPlaceApply}
              </button>
            </form>
            {activeStreet && (
              <p className="text-[10.5px] text-blue-700 font-medium truncate">
                {activeStreet}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

