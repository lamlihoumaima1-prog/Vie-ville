import { Flame, PhoneCall, Shield, Siren, X } from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';

interface EmergencyModalProps {
  t: Translations;
  lang: Language;
  country: string;
  onClose: () => void;
}

interface EmergencyEntry {
  number: string;
  kind: 'medical' | 'fire' | 'police' | 'general';
  label: Record<Language, string>;
}

function getEmergencyNumbers(country: string): EmergencyEntry[] {
  const norm = country.trim().toLowerCase();

  if (norm === 'france') {
    return [
      {
        number: '15',
        kind: 'medical',
        label: {
          fr: 'SAMU — Ambulance & urgences médicales',
          ar: 'الإسعاف — الطوارئ الطبية (SAMU)',
          en: 'SAMU — Ambulance & medical emergencies',
        },
      },
      {
        number: '18',
        kind: 'fire',
        label: {
          fr: 'Pompiers — Incendie & secours',
          ar: 'المطافئ — الحرائق والإنقاذ',
          en: 'Fire & Rescue',
        },
      },
      {
        number: '17',
        kind: 'police',
        label: {
          fr: 'Police Secours',
          ar: 'الشرطة',
          en: 'Police',
        },
      },
      {
        number: '112',
        kind: 'general',
        label: {
          fr: "Numéro d'urgence européen",
          ar: 'رقم الطوارئ الأوروبي الموحد',
          en: 'European Emergency Number',
        },
      },
    ];
  }

  if (norm === 'maroc' || norm === 'morocco') {
    return [
      {
        number: '15',
        kind: 'medical',
        label: {
          fr: 'Protection civile — Ambulance & secours',
          ar: 'الوقاية المدنية — الإسعاف والمطافئ',
          en: 'Civil Protection — Ambulance & Fire',
        },
      },
      {
        number: '19',
        kind: 'police',
        label: {
          fr: 'Police (zone urbaine)',
          ar: 'الشرطة (المجال الحضري)',
          en: 'Police (urban area)',
        },
      },
      {
        number: '177',
        kind: 'police',
        label: {
          fr: 'Gendarmerie Royale (hors ville)',
          ar: 'الدرك الملكي (خارج المدن)',
          en: 'Royal Gendarmerie',
        },
      },
    ];
  }

  if (norm === 'belgique' || norm === 'belgium') {
    return [
      {
        number: '112',
        kind: 'medical',
        label: {
          fr: 'Ambulance & Pompiers (Europe)',
          ar: 'الإسعاف والمطافئ (أوروبا)',
          en: 'Ambulance & Fire (Europe)',
        },
      },
      {
        number: '101',
        kind: 'police',
        label: {
          fr: 'Police',
          ar: 'الشرطة',
          en: 'Police',
        },
      },
    ];
  }

  if (norm === 'suisse' || norm === 'switzerland') {
    return [
      {
        number: '144',
        kind: 'medical',
        label: {
          fr: 'Ambulance / Urgences médicales',
          ar: 'الإسعاف / الطوارئ الطبية',
          en: 'Ambulance / Medical',
        },
      },
      {
        number: '118',
        kind: 'fire',
        label: {
          fr: 'Pompiers',
          ar: 'المطافئ',
          en: 'Fire Department',
        },
      },
      {
        number: '117',
        kind: 'police',
        label: {
          fr: 'Police',
          ar: 'الشرطة',
          en: 'Police',
        },
      },
      {
        number: '112',
        kind: 'general',
        label: {
          fr: "Numéro d'urgence européen",
          ar: 'رقم الطوارئ الأوروبي الموحد',
          en: 'European Emergency Number',
        },
      },
    ];
  }

  if (norm === 'canada' || norm === 'états-unis' || norm === 'usa' || norm === 'united states') {
    return [
      {
        number: '911',
        kind: 'general',
        label: {
          fr: 'Urgences — Ambulance, Pompiers & Police',
          ar: 'الطوارئ — الإسعاف، المطافئ والشرطة',
          en: 'Emergency — Ambulance, Fire & Police',
        },
      },
    ];
  }

  return [
    {
      number: '112',
      kind: 'general',
      label: {
        fr: "Numéro d'urgence international",
        ar: 'رقم الطوارئ الدولي',
        en: 'International Emergency Number',
      },
    },
    {
      number: '911',
      kind: 'medical',
      label: {
        fr: 'Urgences / Ambulance (selon pays)',
        ar: 'الطوارئ / الإسعاف (حسب البلد)',
        en: 'Emergency / Ambulance (where available)',
      },
    },
  ];
}

function renderKindIcon(kind: EmergencyEntry['kind']) {
  switch (kind) {
    case 'medical':
      return <Siren className="w-5 h-5 text-red-700 shrink-0" />;
    case 'fire':
      return <Flame className="w-5 h-5 text-orange-600 shrink-0" />;
    case 'police':
      return <Shield className="w-5 h-5 text-blue-700 shrink-0" />;
    default:
      return <PhoneCall className="w-5 h-5 text-red-700 shrink-0" />;
  }
}

export function EmergencyModal({ t, lang, country, onClose }: EmergencyModalProps) {
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';
  const entries = getEmergencyNumbers(country);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.emergencyTitle}
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-red-200 rounded-xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-red-100 bg-red-50">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
              <Siren className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-red-900 truncate">
                {t.emergencyTitle}
              </h3>
              <p className="text-[11px] font-medium text-red-700 truncate">
                {country} · {t.emergencySubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white hover:bg-red-100 text-red-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={t.closeForm}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-2.5">
          {entries.map((entry) => (
            <a
              key={entry.number}
              href={`tel:${entry.number}`}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-red-50 hover:border-red-300 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  {renderKindIcon(entry.kind)}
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
              <span className="h-9 px-3 inline-flex items-center gap-1 rounded-lg bg-red-600 text-white text-xs font-bold whitespace-nowrap shrink-0">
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
