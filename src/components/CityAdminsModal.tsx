import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { ALL_CITIES_VALUE, type Language, type LocationSelection } from '../types';
import {
  fetchOfficialAdministrations,
  type OfficialAdminContact,
} from '../data/adminDirectoryService';
import type { Translations } from '../data/i18n';

interface CityAdminsModalProps {
  t: Translations;
  lang: Language;
  location: LocationSelection;
  onClose: () => void;
}

export function CityAdminsModal({ t, lang, location, onClose }: CityAdminsModalProps) {
  const [admins, setAdmins] = useState<OfficialAdminContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterText, setFilterText] = useState('');
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';
  const hasCity = Boolean(location.city && location.city !== ALL_CITIES_VALUE);

  useEffect(() => {
    let active = true;
    if (!hasCity) {
      setAdmins([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchOfficialAdministrations(
      location.country,
      location.region,
      location.city,
      location.postalCode
    )
      .then((list) => {
        if (active) setAdmins(list);
      })
      .catch(() => {
        if (active) setAdmins([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasCity, location.country, location.region, location.city, location.postalCode]);

  const filteredAdmins = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter((item) =>
      `${item.name} ${item.address} ${item.email}`.toLowerCase().includes(q)
    );
  }, [admins, filterText]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.cityAdminsTitle}
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {t.cityAdminsTitle}
              </h3>
              {hasCity && (
                <p className="text-[11px] font-medium text-slate-500 truncate">
                  {location.city}
                  {location.postalCode ? ` (${location.postalCode})` : ''}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={t.closeForm}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
          {!hasCity ? (
            <p className="text-xs sm:text-sm text-slate-600 text-center py-6 leading-relaxed">
              {t.cityAdminsSelectCity}
            </p>
          ) : (
            <>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-9 focus-within:bg-white focus-within:border-emerald-500">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 me-2" />
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={t.cityAdminsFilterPlaceholder}
                  className="flex-1 min-w-0 text-xs bg-transparent outline-none"
                />
              </div>

              {loading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>{t.cityAdminsLoading}</span>
                </div>
              ) : filteredAdmins.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">{t.cityAdminsEmpty}</p>
              ) : (
                <ul className="space-y-2.5">
                  {filteredAdmins.map((admin) => {
                    const mapsQuery = encodeURIComponent(
                      [admin.name, admin.address, location.city].filter(Boolean).join(' ')
                    );
                    return (
                      <li
                        key={admin.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            {admin.name}
                          </h4>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Navigation className="w-3 h-3 shrink-0" />
                            <span>{t.cityAdminsDirections}</span>
                          </a>
                        </div>

                        {admin.address && (
                          <p className="flex items-start gap-1.5 text-xs text-slate-700 leading-snug">
                            <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                            <span>{admin.address}</span>
                          </p>
                        )}

                        {admin.phones.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                            {admin.phones.slice(0, 2).map((ph) => (
                              <a
                                key={ph.value}
                                href={`tel:${ph.value.replace(/\s+/g, '')}`}
                                className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-blue-700 hover:underline"
                              >
                                <Phone className="w-3 h-3 shrink-0" />
                                <span>{ph.value}</span>
                              </a>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {admin.email && (
                            <a
                              href={`mailto:${admin.email}`}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-blue-700 hover:underline truncate max-w-full"
                            >
                              <Mail className="w-3 h-3 shrink-0 text-slate-500" />
                              <span className="truncate">{admin.email}</span>
                            </a>
                          )}
                          {admin.website && (
                            <a
                              href={admin.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span>{t.officialBadge}</span>
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
