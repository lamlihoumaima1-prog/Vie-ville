import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  ALL_CITIES_VALUE,
  ALL_NEIGHBORHOODS_VALUE,
  formatSiretDisplay,
  type CategoryDefinition,
  type Language,
  type LocalPost,
  type LocationSelection,
} from '../types';
import { getCategoryMetaFromList, isProPostItem } from '../data/categories';
import {
  fetchRealCityBusinesses,
  type RealCityBusiness,
} from '../data/businessDirectoryService';
import { CategoryIcon } from './CategoryIcon';
import type { Translations } from '../data/i18n';

interface ProDirectoryPanelProps {
  t: Translations;
  lang: Language;
  location: LocationSelection;
  posts: LocalPost[];
  allCategories: CategoryDefinition[];
  externalQuery?: string;
}

interface ProGroup {
  neighborhood: string;
  items: LocalPost[];
}

export function ProDirectoryPanel({
  t,
  lang,
  location,
  posts,
  allCategories,
  externalQuery,
}: ProDirectoryPanelProps) {
  const [filterText, setFilterText] = useState(externalQuery ?? '');
  const [selectedHood, setSelectedHood] = useState<string>(ALL_NEIGHBORHOODS_VALUE);
  const [copiedId, setCopiedId] = useState<string>('');
  const [businesses, setBusinesses] = useState<RealCityBusiness[]>([]);
  const [bizLoading, setBizLoading] = useState(false);

  const hasCity = Boolean(location.city && location.city !== ALL_CITIES_VALUE);

  useEffect(() => {
    if (externalQuery !== undefined) {
      setFilterText(externalQuery);
    }
  }, [externalQuery]);

  // Live lookup of ALL real registered commercial businesses in the city
  useEffect(() => {
    let active = true;
    if (!hasCity) {
      setBusinesses([]);
      setBizLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setBizLoading(true);
      fetchRealCityBusinesses(
        location.country,
        location.region,
        location.city,
        location.postalCode,
        filterText
      )
        .then((list) => {
          if (active) setBusinesses(list);
        })
        .finally(() => {
          if (active) setBizLoading(false);
        });
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [hasCity, location.country, location.region, location.city, location.postalCode, filterText]);

  // All published Pro listings on 100s in the selected country / city
  const cityProPosts = useMemo(() => {
    const countryLower = location.country.trim().toLowerCase();
    const cityLower = location.city.trim().toLowerCase();

    return posts.filter((post) => {
      if (!isProPostItem(post, allCategories)) return false;
      if (post.country.trim().toLowerCase() !== countryLower) return false;
      if (hasCity && post.city.trim().toLowerCase() !== cityLower) return false;
      return true;
    });
  }, [posts, allCategories, location.country, location.city, hasCity]);

  const normalizeHoodName = (raw: string): string => {
    const trimmed = raw.trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === t.allNeighborhoods.toLowerCase() ||
      trimmed.toLowerCase() === ALL_NEIGHBORHOODS_VALUE.toLowerCase()
    ) {
      return t.proDirUnknownNeighborhood;
    }
    return trimmed;
  };

  // Distinct sorted neighborhoods available across published Pros & OSM businesses
  const availableNeighborhoods = useMemo(() => {
    const set = new Set<string>();
    for (const post of cityProPosts) {
      set.add(normalizeHoodName(post.neighborhood));
    }
    for (const biz of businesses) {
      if (biz.neighborhood) set.add(biz.neighborhood);
    }
    const locale = lang === 'ar' ? 'ar' : lang === 'en' ? 'en' : 'fr';
    return Array.from(set).sort((a, b) => {
      if (a === t.proDirUnknownNeighborhood) return 1;
      if (b === t.proDirUnknownNeighborhood) return -1;
      return a.localeCompare(b, locale);
    });
  }, [cityProPosts, businesses, lang, t.proDirUnknownNeighborhood, t.allNeighborhoods]);

  // Group & sort published Pros by neighborhood
  const groups = useMemo<ProGroup[]>(() => {
    const needle = filterText.trim().toLowerCase();
    const locale = lang === 'ar' ? 'ar' : lang === 'en' ? 'en' : 'fr';
    const map = new Map<string, LocalPost[]>();

    for (const post of cityProPosts) {
      const hood = normalizeHoodName(post.neighborhood);
      if (selectedHood !== ALL_NEIGHBORHOODS_VALUE && hood !== selectedHood) {
        continue;
      }

      if (needle) {
        const meta = getCategoryMetaFromList(post.category, allCategories);
        const haystack = [
          post.officialAgency,
          post.sourceLabel,
          post.authorName,
          post.title,
          post.address,
          post.neighborhood,
          post.contactPhone,
          meta.label[lang],
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) continue;
      }

      const list = map.get(hood) ?? [];
      list.push(post);
      map.set(hood, list);
    }

    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      if (a === t.proDirUnknownNeighborhood) return 1;
      if (b === t.proDirUnknownNeighborhood) return -1;
      return a.localeCompare(b, locale);
    });

    return sortedKeys.map((neighborhood) => {
      const items = (map.get(neighborhood) ?? []).slice().sort((a, b) => {
        const nameA = (a.officialAgency || a.sourceLabel || a.authorName || a.title).trim();
        const nameB = (b.officialAgency || b.sourceLabel || b.authorName || b.title).trim();
        return nameA.localeCompare(nameB, locale);
      });
      return { neighborhood, items };
    });
  }, [cityProPosts, filterText, selectedHood, allCategories, lang, t.proDirUnknownNeighborhood, t.allNeighborhoods]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((b) => {
      if (
        selectedHood !== ALL_NEIGHBORHOODS_VALUE &&
        b.neighborhood &&
        b.neighborhood !== selectedHood
      ) {
        return false;
      }
      return true;
    });
  }, [businesses, selectedHood]);

  const totalPublished = useMemo(
    () => groups.reduce((acc, g) => acc + g.items.length, 0),
    [groups]
  );
  const totalCount = totalPublished + filteredBusinesses.length;

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">{t.proDirTitle}</h2>
            <p className="text-[11px] text-slate-500 truncate">
              {hasCity ? `${location.city} · ${location.country}` : location.country}
              {' · '}
              <span className="font-mono tabular-nums font-semibold text-red-600">
                {totalCount} {totalCount <= 1 ? t.proDirCountOne : t.proDirCountMany}
              </span>
            </p>
          </div>
        </div>
        {bizLoading && <Loader2 className="w-4 h-4 animate-spin text-red-600 shrink-0" />}
      </div>

      {/* Filters: Search (live against public business registry) + Neighborhood dropdown */}
      <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={t.proDirFilterPlaceholder}
            className="w-full h-9 ps-8 pe-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-red-500 outline-none"
          />
        </div>

        <select
          value={
            selectedHood !== ALL_NEIGHBORHOODS_VALUE &&
            !availableNeighborhoods.includes(selectedHood)
              ? ALL_NEIGHBORHOODS_VALUE
              : selectedHood
          }
          onChange={(e) => setSelectedHood(e.target.value)}
          aria-label={t.neighborhoodLabel}
          className="w-full h-9 px-2.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-red-500 outline-none cursor-pointer"
        >
          <option value={ALL_NEIGHBORHOODS_VALUE}>{t.allNeighborhoods}</option>
          {availableNeighborhoods.map((hood) => (
            <option key={hood} value={hood}>
              {hood}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4 max-h-[62vh] overflow-y-auto pe-0.5">
        {/* Section 1: Active Pros published on 100s (grouped & sorted by neighborhood) */}
        {groups.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 px-1">
              <Users className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>{t.proDirPublishedHeading}</span>
              <span className="font-mono tabular-nums text-red-600">({totalPublished})</span>
            </h3>

            {groups.map((group) => (
              <div key={group.neighborhood} className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="truncate">{group.neighborhood}</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums font-bold text-red-600 shrink-0">
                    {group.items.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.items.map((post) => {
                    const meta = getCategoryMetaFromList(post.category, allCategories);
                    const displayName = (
                      post.officialAgency ||
                      post.sourceLabel ||
                      post.authorName
                    ).trim();

                    return (
                      <article
                        key={post.id}
                        className="bg-white border-2 border-red-500 rounded-xl p-3 space-y-2"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.softBgClass} ${meta.iconColorClass}`}
                          >
                            <CategoryIcon name={meta.iconName} className="w-4 h-4" />
                          </span>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold leading-none">
                                {t.entryPro}
                              </span>
                              <span className={`text-[11px] font-semibold ${meta.iconColorClass}`}>
                                {meta.label[lang]}
                              </span>
                              {post.isOfficialVerified && (
                                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-blue-700">
                                  <BadgeCheck className="w-3.5 h-3.5 shrink-0" />
                                  <span>{post.officialAgency || t.officialBadge}</span>
                                </span>
                              )}
                            </div>

                            <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                              {displayName}
                            </div>
                            <div className="text-[11px] text-slate-600">{post.title}</div>
                            {post.siret && (
                              <div className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                                <ShieldCheck className="w-3 h-3 shrink-0" />
                                <span>{formatSiretDisplay(post.siret)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          {/* Address */}
                          <div className="flex items-start justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                              <span className="text-slate-800 font-medium leading-snug">
                                {[post.address, group.neighborhood, post.city]
                                  .filter(Boolean)
                                  .join(', ')}
                              </span>
                            </div>
                            {post.address && (
                              <button
                                type="button"
                                onClick={() => void handleCopy(`${post.id}_addr`, post.address)}
                                aria-label={t.copyPhone}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
                              >
                                {copiedId === `${post.id}_addr` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Phone */}
                          <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              {post.contactPhone ? (
                                <a
                                  href={`tel:${post.contactPhone.replace(/\s+/g, '')}`}
                                  className="font-mono tabular-nums font-bold text-emerald-700 hover:underline"
                                >
                                  {post.contactPhone}
                                </a>
                              ) : (
                                <span className="text-slate-500">{t.proDirNotListed}</span>
                              )}
                            </div>
                            {post.contactPhone && (
                              <button
                                type="button"
                                onClick={() => void handleCopy(`${post.id}_ph`, post.contactPhone)}
                                aria-label={t.copyPhone}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
                              >
                                {copiedId === `${post.id}_ph` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>

                          {/* Email */}
                          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-500">
                            <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{t.proDirNotListed}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Section 2: Real commercial businesses registered in the city */}
        <div className="space-y-2">
          <div className="space-y-0.5 px-1">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>{t.proDirRegistryHeading}</span>
              <span className="font-mono tabular-nums text-red-600">
                ({filteredBusinesses.length})
              </span>
            </h3>
            <p className="text-[11px] text-slate-500">{t.proDirRegistryNote}</p>
          </div>

          {!hasCity ? (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-3">
              {t.adminDirPickCityHint}
            </p>
          ) : bizLoading && filteredBusinesses.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-4 justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-red-600" />
              <span>{t.geoLoading}</span>
            </div>
          ) : filteredBusinesses.length === 0 ? (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-3 text-center">
              {t.proDirEmpty}
            </p>
          ) : (
            <div className="space-y-2">
              {filteredBusinesses.map((biz) => (
                <article
                  key={biz.id}
                  className="bg-white border-2 border-red-400 rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold leading-none">
                          {t.entryPro}
                        </span>
                        {biz.sector && (
                          <span className="text-[11px] font-semibold text-red-700">
                            {biz.sector}
                          </span>
                        )}
                        {biz.neighborhood && (
                          <span className="text-[11px] text-slate-500">
                            · {biz.neighborhood}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {biz.name}
                      </h4>
                      {biz.siret && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          <span>{formatSiretDisplay(biz.siret)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {/* Address */}
                    <div className="flex items-start justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                        <span className="text-slate-800 font-medium leading-snug">
                          {biz.address || t.proDirNotListed}
                        </span>
                      </div>
                      {biz.address && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(`${biz.id}_addr`, biz.address)}
                          aria-label={t.copyPhone}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
                        >
                          {copiedId === `${biz.id}_addr` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {biz.phone ? (
                          <a
                            href={`tel:${biz.phone.replace(/\s+/g, '')}`}
                            className="font-mono tabular-nums font-bold text-emerald-700 hover:underline"
                          >
                            {biz.phone}
                          </a>
                        ) : (
                          <span className="text-slate-500">{t.proDirNotListed}</span>
                        )}
                      </div>
                    </div>

                    {/* Email */}
                    <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        {biz.email ? (
                          <a
                            href={`mailto:${biz.email}`}
                            className="text-blue-700 font-semibold break-all hover:underline"
                          >
                            {biz.email}
                          </a>
                        ) : (
                          <span className="text-slate-500">{t.proDirNotListed}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
