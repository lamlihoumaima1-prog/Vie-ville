import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Building2,
  Car,
  ChevronRight,
  ExternalLink,
  Film,
  Flame,
  Fuel,
  Globe,
  Hotel,
  Mail,
  MapPin,
  Navigation,
  Phone,
  PhoneCall,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Siren,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UtensilsCrossed,
  Wifi,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { FilterCategoryId, Language, LocationSelection } from '../types';
import type { Translations } from '../data/i18n';
import type { SavedProvidersMap } from './UtilityRatesModal';

interface ServicesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  t: Translations;
  lang: Language;
  location: LocationSelection;
  onOpenCityAdmins: () => void;
  onOpenEmergency: () => void;
  onOpenHelpNumbers: () => void;
  onOpenUtilityRates: (section?: 'all' | 'energy' | 'internet' | 'fuel') => void;
  onOpenMyAddresses?: () => void;
  savedProviders?: SavedProvidersMap;
  onOpenContact: () => void;
  onOpenReels: () => void;
  onSelectCategory: (category: FilterCategoryId) => void;
  onSearchPosts: (query: string) => void;
}

interface CustomServiceEntry {
  id: string;
  title: string;
  description?: string;
  url?: string;
  phone?: string;
}

const STORAGE_CUSTOM_SERVICES_KEY = 'vieville_custom_services_v1';

function normalizeSafeServiceUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function loadCustomServices(): CustomServiceEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_SERVICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: CustomServiceEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<CustomServiceEntry>;
      if (typeof obj.id !== 'string' || typeof obj.title !== 'string') continue;
      const cleanTitle = obj.title.trim().slice(0, 80);
      if (!cleanTitle) continue;
      const safeUrl =
        typeof obj.url === 'string' ? normalizeSafeServiceUrl(obj.url) ?? undefined : undefined;
      const cleanPhone =
        typeof obj.phone === 'string'
          ? obj.phone.replace(/[^\d+\s().-]/g, '').trim().slice(0, 30) || undefined
          : undefined;
      out.push({
        id: obj.id,
        title: cleanTitle,
        ...(typeof obj.description === 'string' && obj.description.trim()
          ? { description: obj.description.trim().slice(0, 140) }
          : {}),
        ...(safeUrl ? { url: safeUrl } : {}),
        ...(cleanPhone ? { phone: cleanPhone } : {}),
      });
    }
    return out;
  } catch {
    return [];
  }
}

interface ServiceItem {
  id: string;
  section: 'mobility' | 'shopping' | 'public' | 'stay' | 'tech';
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
  badge?: string;
  actionType: 'callback' | 'external' | 'category' | 'search';
  onAction?: () => void;
  externalUrl?: string;
  categoryTarget?: FilterCategoryId;
  searchQuery?: string;
  quickLinks?: Array<{ label: string; url: string }>;
}

export function ServicesDrawer({
  isOpen,
  onClose,
  t,
  lang,
  location,
  onOpenCityAdmins,
  onOpenEmergency,
  onOpenHelpNumbers,
  onOpenUtilityRates,
  onOpenMyAddresses,
  savedProviders,
  onOpenContact,
  onOpenReels,
  onSelectCategory,
  onSearchPosts,
}: ServicesDrawerProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [customServices, setCustomServices] = useState<CustomServiceEntry[]>(loadCustomServices);
  const [addServiceOpen, setAddServiceOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newError, setNewError] = useState('');
  const isArabic = lang === 'ar';
  const cityName = location.city !== '__ALL_CITIES__' ? location.city : location.country;

  const persistCustomServices = (next: CustomServiceEntry[]) => {
    setCustomServices(next);
    try {
      localStorage.setItem(STORAGE_CUSTOM_SERVICES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddCustomService = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      setNewError(
        lang === 'ar'
          ? 'أدخل اسم الخدمة'
          : lang === 'en'
            ? 'Enter service name'
            : 'Entrez le nom du service'
      );
      return;
    }
    const rawUrl = newUrl.trim();
    let safeUrl: string | undefined;
    if (rawUrl) {
      const normalized = normalizeSafeServiceUrl(rawUrl);
      if (!normalized) {
        setNewError(
          lang === 'ar'
            ? 'أدخل رابط موقع صالح (مثال: doctolib.fr)'
            : lang === 'en'
              ? 'Enter a valid URL (e.g. example.com)'
              : 'Entrez une URL valide (ex: exemple.fr)'
        );
        return;
      }
      safeUrl = normalized;
    }
    const cleanPhone = newPhone.replace(/[^\d+\s().-]/g, '').trim().slice(0, 30);
    if (!safeUrl && !cleanPhone) {
      setNewError(
        lang === 'ar'
          ? 'أضف رابط موقع أو رقم هاتف على الأقل'
          : lang === 'en'
            ? 'Add at least a website URL or phone number'
            : 'Ajoutez au moins un lien web ou un numéro'
      );
      return;
    }
    const entry: CustomServiceEntry = {
      id: `srv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 80),
      ...(newDesc.trim() ? { description: newDesc.trim().slice(0, 140) } : {}),
      ...(safeUrl ? { url: safeUrl } : {}),
      ...(cleanPhone ? { phone: cleanPhone } : {}),
    };
    persistCustomServices([entry, ...customServices]);
    setNewTitle('');
    setNewDesc('');
    setNewUrl('');
    setNewPhone('');
    setNewError('');
    setAddServiceOpen(false);
  };

  const handleDeleteCustomService = (id: string) => {
    persistCustomServices(customServices.filter((s) => s.id !== id));
  };

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const servicesList: ServiceItem[] = useMemo(
    () => [
      // Section: Mobility & Delivery
      {
        id: 'delivery',
        section: 'mobility',
        icon: Truck,
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-700',
        title: t.servicesDeliveryTitle,
        description: t.servicesDeliveryDesc,
        badge: 'Express',
        actionType: 'search',
        searchQuery: 'livraison',
        quickLinks: [
          { label: 'Glovo', url: 'https://glovoapp.com/' },
          { label: 'Uber Eats', url: 'https://www.ubereats.com/' },
          { label: 'Deliveroo', url: 'https://deliveroo.fr/' },
        ],
      },
      {
        id: 'vtc',
        section: 'mobility',
        icon: Car,
        iconBg: 'bg-sky-100',
        iconColor: 'text-sky-700',
        title: t.servicesVtcTitle,
        description: t.servicesVtcDesc,
        actionType: 'search',
        searchQuery: 'taxi transport',
        quickLinks: [
          { label: 'Uber', url: 'https://m.uber.com/' },
          { label: 'Bolt', url: 'https://bolt.eu/' },
          { label: 'Careem', url: 'https://www.careem.com/' },
          { label: 'Heetch', url: 'https://www.heetch.com/' },
        ],
      },
      {
        id: 'maps',
        section: 'mobility',
        icon: Navigation,
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-700',
        title: t.servicesMapsTitle,
        description: t.servicesMapsDesc,
        actionType: 'external',
        externalUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
          cityName
        )}`,
      },

      // Section: Shopping & Food
      {
        id: 'supermarkets',
        section: 'shopping',
        icon: ShoppingCart,
        iconBg: 'bg-red-100',
        iconColor: 'text-red-700',
        title: t.servicesSupermarketsTitle,
        description: t.servicesSupermarketsDesc,
        badge: 'Catalogues',
        actionType: 'category',
        categoryTarget: 'promos',
      },
      {
        id: 'groceries',
        section: 'shopping',
        icon: Store,
        iconBg: 'bg-teal-100',
        iconColor: 'text-teal-700',
        title: t.servicesGroceriesTitle,
        description: t.servicesGroceriesDesc,
        actionType: 'search',
        searchQuery: 'épicerie alimentation بقالة',
      },
      {
        id: 'restaurants',
        section: 'shopping',
        icon: UtensilsCrossed,
        iconBg: 'bg-orange-100',
        iconColor: 'text-orange-700',
        title: t.servicesRestaurantsTitle,
        description: t.servicesRestaurantsDesc,
        actionType: 'search',
        searchQuery: 'restaurant café مطعم مقهى',
      },

      // Section: Public Services & Emergencies
      ...(onOpenMyAddresses
        ? [
            {
              id: 'my_addresses',
              section: 'public' as const,
              icon: BookmarkCheck,
              iconBg: 'bg-indigo-100',
              iconColor: 'text-indigo-700',
              title: 'Mes Choix',
              description:
                lang === 'ar'
                  ? 'Doctolib، Ameli، Mon espace santé، طلب السكن، CAF، الضرائب، الكهرباء والإنترنت وكل روابط المواطن'
                  : lang === 'en'
                    ? 'Doctolib, Ameli, Mon espace santé, housing application, CAF, taxes, utilities & citizen links'
                    : 'Doctolib, Ameli, Mon espace santé, demande de logement, CAF, impôts, énergie & liens citoyens',
              badge: lang === 'ar' ? 'مفضلة' : lang === 'en' ? 'Saved' : 'Favoris',
              actionType: 'callback' as const,
              onAction: () => {
                onClose();
                onOpenMyAddresses();
              },
            },
          ]
        : []),
      {
        id: 'admins',
        section: 'public',
        icon: Building2,
        iconBg: 'bg-blue-100',
        iconColor: 'text-blue-700',
        title: t.servicesAdminsTitle,
        description: t.servicesAdminsDesc,
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenCityAdmins();
        },
      },
      {
        id: 'emergency',
        section: 'public',
        icon: Siren,
        iconBg: 'bg-rose-100',
        iconColor: 'text-rose-700',
        title: t.servicesEmergencyTitle,
        description: t.servicesEmergencyDesc,
        badge: '24/7',
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenEmergency();
        },
      },
      {
        id: 'craftsmen',
        section: 'public',
        icon: Wrench,
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-800',
        title: t.servicesCraftsmenTitle,
        description: t.servicesCraftsmenDesc,
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenHelpNumbers();
        },
      },
      {
        id: 'energy',
        section: 'public',
        icon: Zap,
        iconBg: 'bg-amber-100',
        iconColor: 'text-amber-700',
        title: t.electricityGasPrice,
        description:
          lang === 'ar'
            ? 'تعريفات وأسعار الكهرباء والغاز ومقارنة عروض الشركات'
            : lang === 'en'
              ? 'Electricity and gas rates, energy suppliers and bill comparison'
              : 'Tarifs de l’électricité, du gaz et comparateurs d’énergie',
        badge: lang === 'ar' ? 'كهرباء' : 'Énergie',
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenUtilityRates('energy');
        },
        quickLinks: savedProviders?.energy
          ? [{ label: savedProviders.energy.name, url: savedProviders.energy.url }]
          : undefined,
      },
      {
        id: 'internet',
        section: 'public',
        icon: Wifi,
        iconBg: 'bg-blue-100',
        iconColor: 'text-blue-700',
        title: t.internetPrice,
        description:
          lang === 'ar'
            ? 'عروض واشتراكات بوكس الإنترنت، الألياف البصرية والفورجي'
            : lang === 'en'
              ? 'Home internet plans, fiber broadband and mobile network rates'
              : 'Offres box fibre, forfaits internet et abonnements télécoms',
        badge: 'Fibre/Net',
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenUtilityRates('internet');
        },
        quickLinks: savedProviders?.internet
          ? [{ label: savedProviders.internet.name, url: savedProviders.internet.url }]
          : undefined,
      },
      {
        id: 'fuel',
        section: 'public',
        icon: Fuel,
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-700',
        title: t.fuelPrice,
        description:
          lang === 'ar'
            ? 'أسعار الوقود، البنزين، الغازوال ومحطات التوزيع في المنطقة'
            : lang === 'en'
              ? 'Fuel prices, gasoline, diesel rates and nearby gas stations'
              : 'Prix des carburants, essence, gazole et stations-service proches',
        badge: 'Prix/L',
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenUtilityRates('fuel');
        },
        quickLinks: savedProviders?.fuel
          ? [{ label: savedProviders.fuel.name, url: savedProviders.fuel.url }]
          : undefined,
      },

      // Section: Stay & Discovery
      {
        id: 'hotels',
        section: 'stay',
        icon: Hotel,
        iconBg: 'bg-indigo-100',
        iconColor: 'text-indigo-700',
        title: t.servicesHotelsTitle,
        description: t.servicesHotelsDesc,
        actionType: 'external',
        externalUrl: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(cityName)}`,
        quickLinks: [
          {
            label: 'Booking.com',
            url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(cityName)}`,
          },
          {
            label: 'Airbnb',
            url: `https://www.airbnb.com/s/${encodeURIComponent(cityName)}/homes`,
          },
        ],
      },
      {
        id: 'reels',
        section: 'stay',
        icon: Film,
        iconBg: 'bg-fuchsia-100',
        iconColor: 'text-fuchsia-700',
        title: t.servicesReelsTitle,
        description: t.servicesReelsDesc,
        badge: 'Vidéo',
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenReels();
        },
      },

      // Section: AI & Contact
      {
        id: 'gemini',
        section: 'tech',
        icon: Sparkles,
        iconBg: 'bg-purple-100',
        iconColor: 'text-purple-700',
        title: t.servicesGeminiTitle,
        description: t.servicesGeminiDesc,
        badge: 'AI',
        actionType: 'external',
        externalUrl: 'https://gemini.google.com/',
      },
      {
        id: 'contact',
        section: 'tech',
        icon: PhoneCall,
        iconBg: 'bg-emerald-100',
        iconColor: 'text-emerald-700',
        title: t.servicesContactTitle,
        description: t.servicesContactDesc,
        actionType: 'callback',
        onAction: () => {
          onClose();
          onOpenContact();
        },
      },
    ],
    [
      t,
      lang,
      cityName,
      savedProviders,
      onClose,
      onOpenCityAdmins,
      onOpenEmergency,
      onOpenHelpNumbers,
      onOpenUtilityRates,
      onOpenMyAddresses,
      onOpenReels,
      onOpenContact,
    ]
  );

  const filteredCustomServices = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return customServices;
    return customServices.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.description ?? '').toLowerCase().includes(q) ||
        (s.phone ?? '').toLowerCase().includes(q)
    );
  }, [customServices, filterQuery]);

  const filteredServices = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return servicesList;
    return servicesList.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.quickLinks?.some((ql) => ql.label.toLowerCase().includes(q))
    );
  }, [servicesList, filterQuery]);

  const sectionsOrder: Array<{
    id: 'mobility' | 'shopping' | 'public' | 'stay' | 'tech';
    label: string;
  }> = [
    { id: 'mobility', label: t.servicesSecMobility },
    { id: 'shopping', label: t.servicesSecShopping },
    { id: 'public', label: t.servicesSecPublic },
    { id: 'stay', label: t.servicesSecStay },
    { id: 'tech', label: t.servicesSecTech },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Vertical drawer positioned on the left */}
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        className="fixed inset-y-0 left-0 max-w-full flex"
      >
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-r border-slate-200 animate-in slide-in-from-left duration-200">
          {/* Drawer Header */}
          <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white p-4 shrink-0 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5 text-white" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold tracking-tight text-white truncate">
                    {t.servicesDrawerTitle}
                  </h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 text-white shrink-0">
                    {cityName}
                  </span>
                </div>
                <p className="text-xs text-blue-100 truncate mt-0.5">
                  {t.servicesDrawerSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setNewError('');
                  setAddServiceOpen((prev) => !prev);
                }}
                className="h-8 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة' : lang === 'en' ? 'Add' : 'Ajouter'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.servicesClose}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Add Custom Service Form */}
          {addServiceOpen && (
            <form
              onSubmit={handleAddCustomService}
              className="p-3 bg-amber-50 border-b border-amber-200 space-y-2 shrink-0"
            >
              <p className="text-[11.5px] font-bold text-amber-950 flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  {lang === 'ar'
                    ? 'إضافة خدمة جديدة في قائمة الخدمات'
                    : lang === 'en'
                      ? 'Add a new custom service'
                      : 'Ajouter un service personnalisé'}
                </span>
              </p>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                maxLength={80}
                placeholder={
                  lang === 'ar'
                    ? 'اسم الخدمة * (مثال: طبيب، توصيل، بنك...)'
                    : lang === 'en'
                      ? 'Service name *'
                      : 'Nom du service *'
                }
                className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-blue-600"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  maxLength={240}
                  dir="ltr"
                  placeholder={lang === 'ar' ? 'الرابط (https://...)' : 'https://...'}
                  className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-blue-600"
                />
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  maxLength={30}
                  dir="ltr"
                  placeholder={
                    lang === 'ar'
                      ? 'رقم الهاتف (اختياري)'
                      : lang === 'en'
                        ? 'Phone (optional)'
                        : 'Téléphone (optionnel)'
                  }
                  className="h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                maxLength={140}
                placeholder={
                  lang === 'ar'
                    ? 'وصف قصير (اختياري)'
                    : lang === 'en'
                      ? 'Short description (optional)'
                      : 'Description courte (optionnel)'
                }
                className="w-full h-8 px-2.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900 outline-none focus:border-blue-600"
              />
              {newError && (
                <p className="text-[11px] font-semibold text-rose-600">{newError}</p>
              )}
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAddServiceOpen(false);
                    setNewError('');
                  }}
                  className="h-7 px-2.5 rounded-md text-[11px] font-semibold text-slate-700 hover:bg-amber-200/60 cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : lang === 'en' ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  className="h-7 px-3 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ الخدمة' : lang === 'en' ? 'Save service' : 'Enregistrer'}
                </button>
              </div>
            </form>
          )}

          {/* Quick Search inside Drawer */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={t.servicesSearchPlaceholder}
                className="w-full h-9 ps-9 pe-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  className="absolute end-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Services List */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-5">
            {filteredCustomServices.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-800 px-1 flex items-center justify-between">
                  <span>
                    {lang === 'ar'
                      ? 'خدماتي المضافة'
                      : lang === 'en'
                        ? 'My custom services'
                        : 'Mes services ajoutés'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddServiceOpen(true)}
                    className="text-[10.5px] font-bold text-blue-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer normal-case"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{lang === 'ar' ? 'إضافة' : lang === 'en' ? 'Add' : 'Ajouter'}</span>
                  </button>
                </h3>
                <div className="space-y-1.5">
                  {filteredCustomServices.map((item) => (
                    <div
                      key={item.id}
                      className="border border-amber-200 bg-amber-50/40 rounded-xl p-2.5 flex items-center gap-2.5"
                    >
                      <span className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Store className="w-4.5 h-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{item.title}</h4>
                        {item.description && (
                          <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {item.phone && (
                          <a
                            href={`tel:${item.phone}`}
                            title={item.phone}
                            className="w-7 h-7 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 px-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            <span>{lang === 'ar' ? 'فتح' : lang === 'en' ? 'Open' : 'Ouvrir'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomService(item.id)}
                          aria-label={lang === 'ar' ? 'حذف' : lang === 'en' ? 'Remove' : 'Supprimer'}
                          className="w-7 h-7 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sectionsOrder.map((section) => {
              const items = filteredServices.filter((s) => s.section === section.id);
              if (items.length === 0) return null;

              return (
                <div key={section.id} className="space-y-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 px-1">
                    {section.label}
                  </h3>

                  <div className="space-y-1.5">
                    {items.map((item) => {
                      const IconComp = item.icon;

                      const handleCardClick = () => {
                        if (item.actionType === 'callback' && item.onAction) {
                          item.onAction();
                        } else if (item.actionType === 'external' && item.externalUrl) {
                          window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
                        } else if (item.actionType === 'category' && item.categoryTarget) {
                          onClose();
                          onSelectCategory(item.categoryTarget);
                        } else if (item.actionType === 'search' && item.searchQuery) {
                          onClose();
                          onSearchPosts(item.searchQuery);
                        }
                      };

                      return (
                        <div
                          key={item.id}
                          className="group border border-slate-200/90 hover:border-blue-400 bg-white rounded-xl p-3 shadow-2xs hover:shadow-sm transition-all"
                        >
                          <div
                            onClick={handleCardClick}
                            className="flex items-start gap-3 cursor-pointer"
                          >
                            <span
                              className={`w-10 h-10 rounded-xl ${item.iconBg} ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform`}
                            >
                              <IconComp className="w-5 h-5" />
                            </span>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                                  {item.title}
                                </h4>
                                {item.badge && (
                                  <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-blue-100 text-blue-700 shrink-0">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <span className="text-slate-300 group-hover:text-blue-600 transition-colors shrink-0 self-center">
                              {item.actionType === 'external' ? (
                                <ExternalLink className="w-4 h-4" />
                              ) : (
                                <ChevronRight
                                  className={`w-4 h-4 ${isArabic ? 'rotate-180' : ''}`}
                                />
                              )}
                            </span>
                          </div>

                          {/* Quick App Links (e.g. Glovo, Uber, Bolt, Booking, Airbnb) */}
                          {item.quickLinks && item.quickLinks.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                              {item.quickLinks.map((link) => (
                                <a
                                  key={link.label}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-blue-50 text-[10.5px] font-semibold text-slate-700 hover:text-blue-700 transition-colors"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredServices.length === 0 && filteredCustomServices.length === 0 && (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <Store className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold">{t.emptyTitle}</p>
              </div>
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 text-center shrink-0">
            <p className="text-[10.5px] text-slate-500 font-medium">
              Vie&Ville — {cityName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
