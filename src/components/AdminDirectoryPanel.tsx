import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
} from 'lucide-react';
import { ALL_CITIES_VALUE, type Language, type LocationSelection } from '../types';
import { getEmergencyNumbers } from '../data/locations';
import {
  fetchOfficialAdministrations,
  type OfficialAdminContact,
} from '../data/adminDirectoryService';
import {
  expandDirectoryQueryTerms,
  getOfficialPortalsForCountry,
} from '../data/directorySearchService';
import type { Translations } from '../data/i18n';

interface AdminDirectoryPanelProps {
  t: Translations;
  lang: Language;
  location: LocationSelection;
  externalQuery?: string;
}

export function AdminDirectoryPanel({ t, lang, location, externalQuery }: AdminDirectoryPanelProps) {
  const [contacts, setContacts] = useState<OfficialAdminContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const hasCity = Boolean(location.city && location.city !== ALL_CITIES_VALUE);

  useEffect(() => {
    let active = true;
    if (!hasCity) {
      setContacts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setFilterText(externalQuery ?? '');
    fetchOfficialAdministrations(
      location.country,
      location.region,
      location.city,
      location.postalCode
    )
      .then((list) => {
        if (!active) return;
        setContacts(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasCity, location.country, location.region, location.city, location.postalCode]);

  useEffect(() => {
    if (externalQuery !== undefined) {
      setFilterText(externalQuery);
    }
  }, [externalQuery]);

  const queryTerms = expandDirectoryQueryTerms(filterText);

  const countryPortals = getOfficialPortalsForCountry(location.country);
  const filteredPortals = countryPortals.filter((portal) => {
    if (queryTerms.length === 0) return true;
    return queryTerms.some(
      (term) =>
        portal.name.fr.toLowerCase().includes(term) ||
        portal.name.ar.toLowerCase().includes(term) ||
        portal.name.en.toLowerCase().includes(term) ||
        portal.keywords.some((kw) => kw.toLowerCase().includes(term))
    );
  });

  const filteredContacts = contacts.filter((c) => {
    if (queryTerms.length === 0) return true;
    const haystack = `${c.name} ${c.address} ${c.email} ${c.phones
      .map((p) => p.value)
      .join(' ')}`.toLowerCase();
    return queryTerms.some((term) => haystack.includes(term));
  });

  const emergencyNumbers = getEmergencyNumbers(location.country);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {t.adminDirTitle}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {hasCity ? (
                <>
                  {location.city} · {location.country}
                  {' · '}
                  <span className="font-mono tabular-nums font-semibold text-indigo-700">
                    {filteredPortals.length + filteredContacts.length}
                  </span>
                </>
              ) : (
                <>
                  {location.country}
                  {' · '}
                  <span className="font-mono tabular-nums font-semibold text-indigo-700">
                    {filteredPortals.length}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />}
      </div>

      {/* Quick filter across ALL national & city administrations */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder={t.adminDirFilterPlaceholder}
          className="w-full h-9 ps-8 pe-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 outline-none"
        />
      </div>

      {/* Key Official Administrations List (CAF, France Travail, Ameli, Impôts, Mairies, La Poste, ANTS, etc.) */}
      {filteredPortals.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-indigo-900">
            {t.dirSearchPortalsHeading}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {filteredPortals.map((portal) => (
              <a
                key={portal.id}
                href={portal.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {portal.name[lang]}
                  </div>
                  <div className="text-[10.5px] text-indigo-700 font-medium truncate">
                    {portal.websiteUrl.replace(/^https?:\/\//, '')}
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {!hasCity ? (
        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
          {t.adminDirPickCityHint}
        </p>
      ) : loading && contacts.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-4 justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>{t.geoLoading}</span>
        </div>
      ) : contacts.length === 0 ? (
        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-3">
          {t.adminDirEmpty}
        </p>
      ) : (
        <div className="space-y-2.5">
          {filteredContacts.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-3">{t.adminDirEmpty}</p>
          ) : (
            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pe-0.5">
              {filteredContacts.map((admin) => (
                <article
                  key={admin.id}
                  className="border-2 border-indigo-500 rounded-xl bg-indigo-50/20 p-3 space-y-2"
                >
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {admin.name}
                  </h3>

                  <div className="space-y-1.5 text-xs">
                    {/* Address */}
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

                    {/* Phone(s) */}
                    <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1.5">
                      {admin.phones.length > 0 ? (
                        admin.phones.map((ph, idx) => {
                          const key = `${admin.id}_ph_${idx}`;
                          return (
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
                                  <span className="text-[10.5px] text-slate-500 truncate">
                                    {ph.description}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleCopy(key, ph.value)}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                                aria-label={t.copyPhone}
                              >
                                {copiedKey === key ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="flex items-center gap-2 text-slate-500">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{t.adminDirNotListed}</span>
                        </div>
                      )}
                    </div>

                    {/* Email */}
                    <div className="flex items-start justify-between gap-2 bg-white border border-slate-200 rounded-lg p-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        {admin.email ? (
                          <a
                            href={`mailto:${admin.email}`}
                            className="text-blue-700 font-semibold break-all hover:underline"
                          >
                            {admin.email}
                          </a>
                        ) : (
                          <span className="text-slate-500">{t.adminDirNotListed}</span>
                        )}
                      </div>
                      {admin.email && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(`${admin.id}_email`, admin.email)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 shrink-0 cursor-pointer"
                          aria-label={t.adminDirEmailLabel}
                        >
                          {copiedKey === `${admin.id}_email` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Official Website */}
                    {admin.website && (
                      <a
                        href={admin.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 hover:underline px-1 pt-0.5"
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{admin.website}</span>
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Real emergency numbers for the selected country */}
      {emergencyNumbers.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          {emergencyNumbers.map((em) => (
            <a
              key={em.code}
              href={`tel:${em.code}`}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[11px] font-semibold text-rose-800 transition-colors"
            >
              <span className="font-mono font-bold tabular-nums">{em.code}</span>
              <span>{em.label[lang]}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
