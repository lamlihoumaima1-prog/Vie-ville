import { Wrench, PhoneCall, Zap, Droplets, Flame, X } from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';

interface HelpNumbersModalProps {
  t: Translations;
  lang: Language;
  country: string;
  onClose: () => void;
}

interface HelpEntry {
  number: string;
  category: 'electric' | 'water' | 'plumber' | 'gas';
  label: Record<Language, string>;
}

function getHelpNumbers(country: string): HelpEntry[] {
  const norm = country.trim().toLowerCase();

  if (norm === 'france') {
    return [
      {
        number: '09 72 67 50 00',
        category: 'electric',
        label: {
          fr: 'Enedis — Urgence Panne & Sécurité Électricité',
          ar: 'شركة إنيديس — طوارئ أعطال الكهرباء',
          en: 'Enedis — Power Outage & Emergency',
        },
      },
      {
        number: '09 69 32 34 34',
        category: 'water',
        label: {
          fr: 'Veolia / Service des eaux (Fuite & Dépannage)',
          ar: 'خدمات المياه — تسربات وأعطال شبكة الماء',
          en: 'Water Utility (Leak & Emergency)',
        },
      },
      {
        number: '08 00 47 33 33',
        category: 'gas',
        label: {
          fr: 'GRDF — Urgence Sécurité Gaz',
          ar: 'طوارئ الغاز والسلامة',
          en: 'GRDF — Gas Emergency',
        },
      },
      {
        number: '01 40 50 60 70',
        category: 'plumber',
        label: {
          fr: 'SOS Dépannage Plomberie & Serrurerie 24/7',
          ar: 'خدمة طوارئ السباكة والأقفال 24/7',
          en: 'SOS Plumbing & Locksmith 24/7',
        },
      },
    ];
  }

  if (norm === 'maroc' || norm === 'morocco') {
    return [
      {
        number: '080 200 77 77',
        category: 'electric',
        label: {
          fr: 'ONEE / Régie — Urgence Électricité & Eau',
          ar: 'المكتب الوطني للكهرباء والماء الصالح للشرب (أعطال وطوارئ)',
          en: 'Electricity & Water Utility Emergency',
        },
      },
      {
        number: '05 22 20 20 20',
        category: 'plumber',
        label: {
          fr: 'SOS Plombier & Serrurier (Casablanca / Rabat)',
          ar: 'خدمات السباكة وفتح الأقفال الطارئة',
          en: 'SOS Emergency Plumber & Locksmith',
        },
      },
    ];
  }

  return [
    {
      number: '112',
      category: 'electric',
      label: {
        fr: "Service d'assistance technique général",
        ar: 'خدمة المساعدة التقنية العامة',
        en: 'General Technical Assistance',
      },
    },
    {
      number: '911',
      category: 'plumber',
      label: {
        fr: 'Dépannage d’urgence (Plomberie / Électricité)',
        ar: 'طوارئ الصيانة السريعة (سباكة / كهرباء)',
        en: 'Emergency Repair (Plumbing / Electric)',
      },
    },
  ];
}

function renderCategoryIcon(cat: HelpEntry['category']) {
  switch (cat) {
    case 'electric':
      return <Zap className="w-5 h-5 text-amber-600 shrink-0" />;
    case 'water':
      return <Droplets className="w-5 h-5 text-blue-600 shrink-0" />;
    case 'gas':
      return <Flame className="w-5 h-5 text-orange-600 shrink-0" />;
    default:
      return <Wrench className="w-5 h-5 text-indigo-600 shrink-0" />;
  }
}

export function HelpNumbersModal({ t, lang, country, onClose }: HelpNumbersModalProps) {
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';
  const entries = getHelpNumbers(country);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.helpNumbersTitle}
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-amber-200 rounded-xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-100 bg-amber-50">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-amber-950 truncate">
                {t.helpNumbersTitle}
              </h3>
              <p className="text-[11px] font-medium text-amber-800 truncate">
                {country} · {t.helpNumbersSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white hover:bg-amber-100 text-amber-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={t.closeForm}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-2.5">
          {entries.map((entry) => (
            <a
              key={entry.number}
              href={`tel:${entry.number.replace(/\s+/g, '')}`}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  {renderCategoryIcon(entry.category)}
                </span>
                <div className="min-w-0">
                  <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                    {entry.number}
                  </div>
                  <div className="text-xs font-medium text-slate-700 leading-snug">
                    {entry.label[lang]}
                  </div>
                </div>
              </div>
              <span className="h-9 px-3 inline-flex items-center gap-1 rounded-lg bg-amber-600 text-white text-xs font-bold whitespace-nowrap shrink-0">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{t.emergencyCallNow}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
