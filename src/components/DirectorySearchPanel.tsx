import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  X,
} from 'lucide-react';
import {
  ALL_CITIES_VALUE,
  formatSiretDisplay,
  type CategoryDefinition,
  type Language,
  type LocalPost,
  type LocationSelection,
} from '../types';
import { getCategoryMetaFromList, isProPostItem } from '../data/categories';
import {
  expandDirectoryQueryTerms,
  runUnifiedDirectorySearch,
  type DirectorySearchResult,
} from '../data/directorySearchService';
import { CategoryIcon } from './CategoryIcon';
import type { Translations } from '../data/i18n';

interface DirectorySearchPanelProps {
  t: Translations;
  lang: Language;
  location: LocationSelection;
  queryText: string;
  posts: LocalPost[];
  allCategories: CategoryDefinition[];
  onClear: () => void;
}

export function DirectorySearchPanel({
  t,
  lang,
  location,
  queryText,
  posts,
  allCategories,
  onClear,
}: DirectorySearchPanelProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DirectorySearchResult>({
    portals: [],
    stores: [],
    admins: [],
    businesses: [],
  });
  const [copiedKey, setCopiedKey] = useState('');

  const hasCity = Boolean(location.city && location.city !== ALL_CITIES_VALUE);
  const trimmedQuery = queryText.trim();

  useEffect(() => {
    let active = true;
    if (!trimmedQuery) {
      setResult({ portals: [], stores: [], admins: [], businesses: [] });
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setLoading(true);
      runUnifiedDirectorySearch({
        query: trimmedQuery,
        country: location.country,
        region: location.region,
        city: location.city,
        postalCode: location.postalCode,
      })
        .then((res) => {
          if (active) setResult(res);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, location.country, location.region, location.city, location.postalCode]);

  // Also match published Pro/Admin posts on 100s using expanded Arabic/French aliases
  const matchingProPosts = useMemo(() => {
    const terms = expandDirectoryQueryTerms(trimmedQuery);
    if (terms.length === 0) return [];
    const countryLower = location.country.trim().toLowerCase();
    const cityLower = location.city.trim().toLowerCase();

    return posts.filter((post) => {
      if (!isProPostItem(post, allCategories)) return false;
      if (post.country.trim().toLowerCase() !== countryLower) return false;
      if (hasCity && post.city.trim().toLowerCase() !== cityLower) return false;

      const meta = getCategoryMetaFromList(post.category, allCategories);
      const haystack = [
        post.officialAgency,
        post.sourceLabel,
        post.authorName,
        post.title,
        post.description,
        post.address,
        post.neighborhood,
        post.city,
        post.contactPhone,
        post.siret,
        meta.label[lang],
      ]
        .join(' ')
        .toLowerCase();
      return terms.some((term) => haystack.includes(term));
    });
  }, [trimmedQuery, posts, allCategories, location.country, location.city, hasCity, lang]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const totalResults =
    result.portals.length +
    result.admins.length +
    result.stores.length +
    result.businesses.length +
    matchingProPosts.length;

  return (
    <section className="bg-white border-2 border-indigo-500 rounded-xl p-3 sm:p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {t.dirSearchTitle}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              “{trimmedQuery}” · {hasCity ? `${location.city} · ${location.country}` : location.country}
              {' · '}
              <span className="font-mono tabular-nums font-bold text-indigo-700">
                {totalResults}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {loading && <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />}
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t.backToFeed}</span>
          </button>
        </div>
      </div>

      {!hasCity && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {t.adminDirPickCityHint}
        </p>
      )}

      {loading && totalResults === 0 ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>{t.geoLoading}</span>
        </div>
      ) : totalResults === 0 ? (
        <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-6 text-center">
          {t.dirSearchEmpty}
        </p>
      ) : (
        <div className="space-y-4">
          {/* 1. Matched Stores (e.g. Lidl -> Website, Catalog, App + Local Addresses below) */}
          {result.stores.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{t.dirSearchStoresHeading}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.stores.map((store) => (
                  <article
                    key={store.id}
                    className="border border-amber-300 bg-amber-50/40 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg ${store.accentBg} ${store.accentText} font-extrabold text-xs flex items-center justify-center shrink-0`}
                      >
                        {store.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {store.name}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <a
                        href={store.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition-colors"
                      >
                        <Globe className="w-3 h-3 shrink-0" />
                        <span>{t.websiteLinkLabel}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      </a>
                      <a
                        href={store.catalogUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-bold transition-colors"
                      >
                        <Tag className="w-3 h-3 shrink-0" />
                        <span>{t.catalogLinkLabel}</span>
                      </a>
                      <a
                        href={store.appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors"
                      >
                        <Smartphone className="w-3 h-3 shrink-0" />
                        <span>{t.appLinkLabel}</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* 2. Official Administrations (Address, Phone, Email, Official Website) */}
          {result.admins.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>{t.dirSearchAdminsHeading}</span>
                <span className="font-mono tabular-nums text-indigo-700">
                  ({result.admins.length})
                </span>
              </h3>

              <div className="space-y-2">
                {result.admins.map((admin) => (
                  <article
                    key={admin.id}
                    className="border-2 border-indigo-400 bg-indigo-50/20 rounded-xl p-3 space-y-2"
                  >
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900">{admin.name}</h4>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-start justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <span className="text-slate-800 font-medium leading-snug">
                            {admin.address || t.adminDirNotListed}
                          </span>
                        </div>
                        {admin.address && (
                          <button
                            type="button"
                            onClick={() => void handleCopy(`${admin.id}_addr`, admin.address)}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                            aria-label={t.copyPhone}
                          >
                            {copiedKey === `${admin.id}_addr` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      {admin.phones.length > 0 && (
                        <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                          {admin.phones.map((ph, idx) => (
                            <div
                              key={ph.value}
                              className="flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <a
                                  href={`tel:${ph.value.replace(/\s+/g, '')}`}
                                  className="font-mono tabular-nums font-bold text-emerald-700 hover:underline"
                                >
                                  {ph.value}
                                </a>
                                {ph.description && (
                                  <span className="text-[11px] text-slate-500">
                                    {ph.description}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleCopy(`${admin.id}_ph_${idx}`, ph.value)}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                                aria-label={t.copyPhone}
                              >
                                {copiedKey === `${admin.id}_ph_${idx}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {admin.email && (
                        <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <a
                              href={`mailto:${admin.email}`}
                              className="text-blue-700 font-semibold break-all hover:underline"
                            >
                              {admin.email}
                            </a>
                          </div>
                        </div>
                      )}

                      {admin.website && (
                        <a
                          href={admin.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.dirSearchDirectLink}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* 3. Direct Official Portals (e.g. CAF, France Travail, Ameli, Impôts...) */}
          {result.portals.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>{t.dirSearchPortalsHeading}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.portals.map((portal) => (
                  <div
                    key={portal.id}
                    className="border border-blue-200 bg-blue-50/40 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-[10.5px] font-bold text-blue-700 block">
                        {portal.category[lang]}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 block truncate">
                        {portal.name[lang]}
                      </span>
                    </div>
                    <a
                      href={portal.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0 transition-colors"
                    >
                      <span>{t.websiteLinkLabel}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Local Businesses, Companies, Shops & Artisans (Addresses + SIRET + Phones/Links) */}
          {result.businesses.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>{t.dirSearchBizHeading}</span>
                <span className="font-mono tabular-nums text-red-600">
                  ({result.businesses.length})
                </span>
              </h3>

              <div className="space-y-2">
                {result.businesses.map((biz) => {
                  const matchedStoreForBiz = result.stores.find((s) =>
                    biz.name.toLowerCase().includes(s.searchQuery.toLowerCase())
                  );
                  return (
                    <article
                      key={biz.id}
                      className="border border-slate-200 bg-slate-50/70 rounded-xl p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                            {biz.name}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 mt-0.5">
                            {biz.sector && (
                              <span className="font-semibold text-red-700">{biz.sector}</span>
                            )}
                            {biz.siret && (
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-emerald-700 font-semibold">
                                <ShieldCheck className="w-3 h-3 shrink-0" />
                                <span>{formatSiretDisplay(biz.siret)}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {matchedStoreForBiz && (
                          <a
                            href={matchedStoreForBiz.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0"
                          >
                            <Globe className="w-3 h-3 shrink-0" />
                            <span>{t.websiteLinkLabel}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2 text-xs">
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
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                            aria-label={t.copyPhone}
                          >
                            {copiedKey === `${biz.id}_addr` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>

                      {biz.phone && (
                        <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <a
                              href={`tel:${biz.phone.replace(/\s+/g, '')}`}
                              className="font-mono tabular-nums font-bold text-emerald-700 hover:underline"
                            >
                              {biz.phone}
                            </a>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Published Pro / Admin Listings on 100s (with direct phone & address) */}
          {matchingProPosts.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{t.dirSearchPublishedHeading}</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  ({matchingProPosts.length})
                </span>
              </h3>
              <div className="space-y-2">
                {matchingProPosts.map((post) => {
                  const meta = getCategoryMetaFromList(post.category, allCategories);
                  return (
                    <article
                      key={post.id}
                      className="border-2 border-red-400 bg-white rounded-xl p-3 space-y-2"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.softBgClass} ${meta.iconColorClass}`}
                        >
                          <CategoryIcon name={meta.iconName} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900">
                            {post.officialAgency || post.sourceLabel || post.authorName}
                          </div>
                          <div className="text-xs text-slate-600">{post.title}</div>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {post.address && (
                          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span className="text-slate-800 font-medium">
                              {[post.address, post.neighborhood, post.city].filter(Boolean).join(', ')}
                            </span>
                          </div>
                        )}
                        {post.contactPhone && (
                          <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2">
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <a
                                href={`tel:${post.contactPhone.replace(/\s+/g, '')}`}
                                className="font-mono tabular-nums font-bold text-emerald-700 hover:underline"
                              >
                                {post.contactPhone}
                              </a>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopy(`${post.id}_ph`, post.contactPhone)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
                              aria-label={t.copyPhone}
                            >
                              {copiedKey === `${post.id}_ph` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
