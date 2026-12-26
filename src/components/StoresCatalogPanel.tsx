import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Search,
  Smartphone,
  Tag,
} from 'lucide-react';
import { ALL_CITIES_VALUE, type LocationSelection } from '../types';
import {
  getStoresForCountry,
  type StoreCatalogEntry,
  type StoreSector,
} from '../data/storeCatalogs';
import {
  fetchRealCityBusinesses,
  type RealCityBusiness,
} from '../data/businessDirectoryService';
import type { Translations } from '../data/i18n';

interface StoresCatalogPanelProps {
  t: Translations;
  location: LocationSelection;
  storesOverride?: StoreCatalogEntry[];
  compact?: boolean;
}

type SectorFilter = 'all' | StoreSector;

export function StoresCatalogPanel({
  t,
  location,
  storesOverride,
  compact = false,
}: StoresCatalogPanelProps) {
  const [sector, setSector] = useState<SectorFilter>('all');
  const [filterText, setFilterText] = useState('');
  const [expandedStoreId, setExpandedStoreId] = useState<string | null>(null);
  const [addressesByStore, setAddressesByStore] = useState<Record<string, RealCityBusiness[]>>({});
  const [loadingStoreId, setLoadingStoreId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState('');

  const hasCity = Boolean(location.city && location.city !== ALL_CITIES_VALUE);

  const sectorOptions: Array<{ key: SectorFilter; label: string }> = [
    { key: 'all', label: t.sectorAll },
    { key: 'supermarket', label: t.sectorSupermarket },
    { key: 'clothing', label: t.sectorClothing },
    { key: 'home', label: t.sectorHome },
    { key: 'sport', label: t.sectorSport },
    { key: 'tech', label: t.sectorTech },
    { key: 'beauty', label: t.sectorBeauty },
  ];

  const sectorLabelMap: Record<StoreSector, string> = {
    supermarket: t.sectorSupermarket,
    clothing: t.sectorClothing,
    home: t.sectorHome,
    sport: t.sectorSport,
    tech: t.sectorTech,
    beauty: t.sectorBeauty,
  };

  const countryStores = useMemo(
    () => storesOverride ?? getStoresForCountry(location.country),
    [storesOverride, location.country]
  );

  const visibleStores = useMemo(() => {
    if (storesOverride) return storesOverride;
    const needle = filterText.trim().toLowerCase();
    return countryStores.filter((s) => {
      if (sector !== 'all' && s.sector !== sector) return false;
      if (!needle) return true;
      return (
        s.name.toLowerCase().includes(needle) ||
        s.keywords.some((kw) => kw.toLowerCase().includes(needle))
      );
    });
  }, [countryStores, storesOverride, sector, filterText]);

  const handleToggleAddresses = async (store: StoreCatalogEntry) => {
    if (expandedStoreId === store.id) {
      setExpandedStoreId(null);
      return;
    }
    setExpandedStoreId(store.id);
    if (!hasCity) return;

    const cacheKey = `${store.id}__${location.country}__${location.city}`;
    if (addressesByStore[cacheKey]) return;

    setLoadingStoreId(store.id);
    try {
      const results = await fetchRealCityBusinesses(
        location.country,
        location.region,
        location.city,
        location.postalCode,
        store.searchQuery
      );
      setAddressesByStore((prev) => ({
        ...prev,
        [cacheKey]: results.slice(0, 6),
      }));
    } finally {
      setLoadingStoreId(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (visibleStores.length === 0 && compact) return null;

  return (
    <section
      className={`bg-white rounded-xl p-3 space-y-2.5 ${
        compact ? 'border-2 border-amber-400' : 'border-2 border-amber-500'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Tag className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {compact ? t.searchStoresMatchTitle : t.catalogsTitle}
            </h2>
            {!compact && (
              <p className="text-[11px] text-slate-500 truncate">
                {hasCity ? `${location.city} · ${location.country}` : location.country}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Filter bar & sector chips (full directory mode only) */}
      {!compact && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={t.catalogsSearchPlaceholder}
              className="w-full h-8 ps-8 pe-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-amber-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {sectorOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSector(opt.key)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  sector === opt.key
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Store cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {visibleStores.map((store) => {
          const isExpanded = expandedStoreId === store.id;
          const cacheKey = `${store.id}__${location.country}__${location.city}`;
          const foundAddresses = addressesByStore[cacheKey] ?? [];
          const isLoadingAddr = loadingStoreId === store.id;

          return (
            <article
              key={store.id}
              className="border border-slate-200 rounded-xl p-2.5 bg-slate-50/60 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg ${store.accentBg} ${store.accentText} font-extrabold text-xs flex items-center justify-center shrink-0`}
                  >
                    {store.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {store.name}
                    </h3>
                    <span className="text-[10.5px] text-slate-500 block truncate">
                      {sectorLabelMap[store.sector]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons: Promos/Catalog | Website | App | Local Addresses */}
              <div className="flex flex-wrap gap-1.5">
                <a
                  href={store.catalogUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-bold transition-colors"
                >
                  <Tag className="w-3 h-3 shrink-0" />
                  <span>{t.catalogLinkLabel}</span>
                </a>

                <a
                  href={store.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-blue-400 text-slate-800 text-[11px] font-semibold transition-colors"
                >
                  <Globe className="w-3 h-3 text-blue-600 shrink-0" />
                  <span>{t.websiteLinkLabel}</span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
                </a>

                <a
                  href={store.appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors"
                >
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>{t.appLinkLabel}</span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleToggleAddresses(store)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                    isExpanded
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{isExpanded ? t.hideAddressesLabel : t.findAddressesLabel}</span>
                </button>
              </div>

              {/* Inline live city addresses */}
              {isExpanded && (
                <div className="pt-1.5 border-t border-slate-200 space-y-1.5 text-[11px]">
                  {!hasCity ? (
                    <p className="text-slate-500">{t.adminDirPickCityHint}</p>
                  ) : isLoadingAddr ? (
                    <div className="flex items-center gap-1.5 text-slate-500 py-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                      <span>{t.geoLoading}</span>
                    </div>
                  ) : foundAddresses.length === 0 ? (
                    <p className="text-slate-500">{t.noStoreAddressFound}</p>
                  ) : (
                    foundAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="flex items-start justify-between gap-1.5 bg-white border border-slate-200 rounded-md p-1.5"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{addr.name}</div>
                          <div className="text-slate-600 leading-snug">
                            {addr.address || t.proDirNotListed}
                          </div>
                        </div>
                        {addr.address && (
                          <button
                            type="button"
                            onClick={() => void handleCopy(addr.id, addr.address)}
                            aria-label={t.copyPhone}
                            className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            {copiedId === addr.id ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-slate-600" />
                            )}
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
