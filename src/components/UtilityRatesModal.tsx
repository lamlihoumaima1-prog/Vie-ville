import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Fuel,
  Plus,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';

export type UtilitySection = 'all' | 'energy' | 'internet' | 'fuel';

export interface SavedUtilityProvider {
  name: string;
  url: string;
}

export const STORAGE_SAVED_PROVIDERS_KEY = 'amigo_100s_saved_providers';

export interface SavedProvidersMap {
  energy?: SavedUtilityProvider;
  internet?: SavedUtilityProvider;
  fuel?: SavedUtilityProvider;
}

export function loadSavedProviders(): SavedProvidersMap {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_PROVIDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        const result: SavedProvidersMap = {};
        for (const key of ['energy', 'internet', 'fuel'] as const) {
          const val = obj[key];
          if (
            val &&
            typeof val === 'object' &&
            typeof (val as SavedUtilityProvider).name === 'string' &&
            typeof (val as SavedUtilityProvider).url === 'string'
          ) {
            result[key] = {
              name: (val as SavedUtilityProvider).name,
              url: (val as SavedUtilityProvider).url,
            };
          }
        }
        return result;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

interface ProviderPreset {
  id: string;
  name: string;
  url: string;
  countries: 'FR' | 'MA' | 'ALL';
}

const ENERGY_PROVIDERS: ProviderPreset[] = [
  { id: 'edf', name: 'EDF & Moi', url: 'https://particulier.edf.fr/fr/accueil/espace-client/tableau-de-bord.html', countries: 'FR' },
  { id: 'engie', name: 'Engie Particuliers', url: 'https://particuliers.engie.fr/', countries: 'FR' },
  { id: 'total_energy', name: 'TotalEnergies', url: 'https://www.totalenergies.fr/clients/connexion', countries: 'FR' },
  { id: 'enedis', name: 'Enedis (Mon Compteur)', url: 'https://mon-compte-particulier.enedis.fr/', countries: 'FR' },
  { id: 'octopus', name: 'Octopus Energy', url: 'https://octopusenergy.fr/', countries: 'FR' },
  { id: 'vattenfall', name: 'Vattenfall', url: 'https://www.vattenfall.fr/', countries: 'FR' },
  { id: 'onee', name: 'ONEE Branche Électricité', url: 'https://www.one.org.ma/', countries: 'MA' },
  { id: 'lydec', name: 'Lydec / SRM', url: 'https://www.lydec.ma/', countries: 'MA' },
  { id: 'redal', name: 'Redal E-Services', url: 'https://www.redal.ma/', countries: 'MA' },
];

const INTERNET_PROVIDERS: ProviderPreset[] = [
  { id: 'orange', name: 'Orange & Moi', url: 'https://espace-client.orange.fr/', countries: 'FR' },
  { id: 'free', name: 'Free / Freebox', url: 'https://subscribe.free.fr/login/', countries: 'FR' },
  { id: 'sfr', name: 'SFR & Moi', url: 'https://espace-client.sfr.fr/', countries: 'FR' },
  { id: 'bouygues', name: 'Bouygues Telecom', url: 'https://www.bouyguestelecom.fr/mon-compte', countries: 'FR' },
  { id: 'iam', name: 'Maroc Telecom (MT)', url: 'https://www.iam.ma/', countries: 'MA' },
  { id: 'inwi', name: 'My inwi', url: 'https://www.inwi.ma/', countries: 'MA' },
  { id: 'orange_ma', name: 'Orange et Moi (MA)', url: 'https://www.orange.ma/', countries: 'MA' },
];

const FUEL_PROVIDERS: ProviderPreset[] = [
  { id: 'prix_gouv', name: 'Prix-Carburants.gouv.fr', url: 'https://www.prix-carburants.gouv.fr/', countries: 'FR' },
  { id: 'gasoil_now', name: 'Gasoil Now (Carte)', url: 'https://www.gasoilnow.com/', countries: 'ALL' },
  { id: 'total_fuel', name: 'TotalEnergies Stations', url: 'https://services.totalenergies.fr/', countries: 'FR' },
  { id: 'afriquia', name: 'Afriquia / Winxo', url: 'https://www.afriquiasmdc.com/', countries: 'MA' },
];

interface UtilityRatesModalProps {
  t: Translations;
  lang: Language;
  country: string;
  initialSection?: UtilitySection;
  onProvidersChanged?: (next: SavedProvidersMap) => void;
  onClose: () => void;
}

export function UtilityRatesModal({
  t,
  lang,
  country,
  initialSection = 'all',
  onProvidersChanged,
  onClose,
}: UtilityRatesModalProps) {
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';
  const countryLower = country.trim().toLowerCase();
  const isFrance = countryLower === 'france';
  const isMorocco = countryLower.includes('maroc') || countryLower.includes('morocco');

  const [section, setSection] = useState<UtilitySection>(initialSection);
  const [savedProviders, setSavedProviders] = useState<SavedProvidersMap>(loadSavedProviders);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  const persistProviders = (next: SavedProvidersMap) => {
    setSavedProviders(next);
    try {
      localStorage.setItem(STORAGE_SAVED_PROVIDERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    onProvidersChanged?.(next);
  };

  const handleSelectFavorite = (key: 'energy' | 'internet' | 'fuel', prov: SavedUtilityProvider) => {
    persistProviders({ ...savedProviders, [key]: prov });
  };

  const handleClearFavorite = (key: 'energy' | 'internet' | 'fuel') => {
    const next = { ...savedProviders };
    delete next[key];
    persistProviders(next);
  };

  const handleSaveCustom = (key: 'energy' | 'internet' | 'fuel', e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    const rawUrl = customUrl.trim();
    if (!cleanName || !rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    handleSelectFavorite(key, { name: cleanName, url: normalizedUrl });
    setCustomName('');
    setCustomUrl('');
  };

  const filterList = (list: ProviderPreset[]) => {
    if (isFrance) return list.filter((p) => p.countries === 'FR' || p.countries === 'ALL');
    if (isMorocco) return list.filter((p) => p.countries === 'MA' || p.countries === 'ALL');
    return list;
  };

  const labels = {
    subscribedTitle:
      lang === 'ar'
        ? 'شركتي المشترك بها (فتح التطبيق)'
        : lang === 'en'
          ? 'My Subscribed App / Portal'
          : 'Mon application fournisseur',
    chooseProvider:
      lang === 'ar'
        ? 'اختر شركة الكهرباء/الخدمة لفتح تطبيقها وحفظها:'
        : lang === 'en'
          ? 'Choose your company to open its app & save it:'
          : 'Choisissez votre fournisseur pour ouvrir son application :',
    openApp:
      lang === 'ar' ? 'فتح التطبيق' : lang === 'en' ? 'Open app' : 'Ouvrir l’appli',
    customPlaceholderName:
      lang === 'ar' ? 'اسم الشركة...' : lang === 'en' ? 'Company name...' : 'Nom du fournisseur...',
    customPlaceholderUrl:
      lang === 'ar' ? 'رابط التطبيق أو الموقع...' : lang === 'en' ? 'App / website URL...' : 'Lien appli / site...',
    saveBtn: lang === 'ar' ? 'حفظ' : lang === 'en' ? 'Save' : 'Enregistrer',
  };

  const renderSectionCard = (
    key: 'energy' | 'internet' | 'fuel',
    title: string,
    icon: React.ReactNode,
    themeBorder: string,
    themeBg: string,
    themeTitle: string,
    providers: ProviderPreset[],
    ratesContent: React.ReactNode
  ) => {
    const favorite = savedProviders[key];
    const visibleList = filterList(providers);

    return (
      <div className={`p-3 rounded-xl border ${themeBorder} ${themeBg} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <div className={`flex items-center gap-2 text-xs sm:text-sm font-bold ${themeTitle}`}>
            {icon}
            <span>{title}</span>
          </div>
          {favorite && (
            <div className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-300 px-2 py-1 shadow-xs">
              <a
                href={favorite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:text-emerald-950"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{favorite.name}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
              <button
                type="button"
                onClick={() => handleClearFavorite(key)}
                title={t.closeForm}
                aria-label={`${t.closeForm} ${favorite.name}`}
                className="text-slate-500 hover:bg-slate-100 rounded p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Indicative rates */}
        {ratesContent}

        {/* Provider App Launcher */}
        <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
          <p className="text-[11px] font-semibold text-slate-700">{labels.chooseProvider}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {visibleList.map((prov) => {
              const isFav = favorite?.name === prov.name;
              return (
                <div
                  key={prov.id}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border bg-white ${
                    isFav ? 'border-emerald-500 ring-1 ring-emerald-300' : 'border-slate-200'
                  }`}
                >
                  <a
                    href={prov.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-0 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-blue-700 truncate"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">{prov.name}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      isFav
                        ? handleClearFavorite(key)
                        : handleSelectFavorite(key, { name: prov.name, url: prov.url })
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                      isFav
                        ? 'bg-emerald-600 text-white hover:bg-rose-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white'
                    }`}
                  >
                    {isFav ? '✓' : labels.saveBtn}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Custom provider URL input (if user's company isn't listed) */}
          {section === key && (
            <form
              onSubmit={(e) => handleSaveCustom(key, e)}
              className="pt-1 flex flex-wrap sm:flex-nowrap items-center gap-1"
            >
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={labels.customPlaceholderName}
                className="flex-1 min-w-[110px] bg-white border border-slate-200 rounded-lg px-2 h-8 text-xs outline-none focus:border-blue-500"
              />
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder={labels.customPlaceholderUrl}
                className="flex-1 min-w-[130px] bg-white border border-slate-200 rounded-lg px-2 h-8 text-xs outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!customName.trim() || !customUrl.trim()}
                className="h-8 px-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-40 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{labels.saveBtn}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {labels.subscribedTitle} — {country}
              </h3>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                ⚡ {t.electricityGasPrice} · 🌐 {t.internetPrice} · ⛽ {t.fuelPrice}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={t.closeForm}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Filter Tabs */}
        <div className="px-4 py-2 border-b border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              { id: 'all', label: t.sectorAll },
              { id: 'energy', label: `⚡ ${t.electricityGasPrice}` },
              { id: 'internet', label: `🌐 ${t.internetPrice}` },
              { id: 'fuel', label: `⛽ ${t.fuelPrice}` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                section === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
          {(section === 'all' || section === 'energy') &&
            renderSectionCard(
              'energy',
              t.electricityGasPrice,
              <Zap className="w-4 h-4 text-amber-600" />,
              'border-amber-200',
              'bg-amber-50/50',
              'text-amber-900',
              ENERGY_PROVIDERS,
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-800">
                <div className="p-2 bg-white rounded-lg border border-amber-100">
                  <span className="block text-[10px] text-slate-400">Électricité (Base TRV)</span>
                  <span className="font-mono tabular-nums text-sm text-amber-950">~0.2516 € / kWh</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-amber-100">
                  <span className="block text-[10px] text-slate-400">Gaz (Tarif réglementé)</span>
                  <span className="font-mono tabular-nums text-sm text-amber-950">~0.089 € / kWh</span>
                </div>
              </div>
            )}

          {(section === 'all' || section === 'internet') &&
            renderSectionCard(
              'internet',
              t.internetPrice,
              <Wifi className="w-4 h-4 text-blue-600" />,
              'border-blue-200',
              'bg-blue-50/50',
              'text-blue-900',
              INTERNET_PROVIDERS,
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-800">
                <div className="p-2 bg-white rounded-lg border border-blue-100">
                  <span className="block text-[10px] text-slate-400">Fibre Standard (1 Gb/s)</span>
                  <span className="font-mono tabular-nums text-sm text-blue-950">~22.99 € - 39.99 € / mois</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-blue-100">
                  <span className="block text-[10px] text-slate-400">Box 5G / 4G Fixe</span>
                  <span className="font-mono tabular-nums text-sm text-blue-950">~29.99 € / mois</span>
                </div>
              </div>
            )}

          {(section === 'all' || section === 'fuel') &&
            renderSectionCard(
              'fuel',
              t.fuelPrice,
              <Fuel className="w-4 h-4 text-emerald-600" />,
              'border-emerald-200',
              'bg-emerald-50/50',
              'text-emerald-900',
              FUEL_PROVIDERS,
              <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-800">
                <div className="p-2 bg-white rounded-lg border border-emerald-100">
                  <span className="block text-[10px] text-slate-400">Gazole (B7)</span>
                  <span className="font-mono tabular-nums text-xs sm:text-sm text-emerald-950">~1.68 € / L</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-emerald-100">
                  <span className="block text-[10px] text-slate-400">SP95 (E10)</span>
                  <span className="font-mono tabular-nums text-xs sm:text-sm text-emerald-950">~1.76 € / L</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-emerald-100">
                  <span className="block text-[10px] text-slate-400">SP98</span>
                  <span className="font-mono tabular-nums text-xs sm:text-sm text-emerald-950">~1.83 € / L</span>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

