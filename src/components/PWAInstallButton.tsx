import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import type { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  className?: string;
}

export function PWAInstallButton({ lang, className }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isRtl = lang === 'ar';

  const tx =
    lang === 'ar'
      ? {
          btnShort: 'تثبيت',
          btnTitle: 'تثبيت التطبيق على الهاتف (أندرويد وآيفون)',
          modalTitle: 'تثبيت Vie&Ville كتطبيق',
          iosStep1: '1. اضغط على زر المشاركة (Share) في شريط Safari.',
          iosStep2: '2. مرّر واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
          androidStep1: '1. افتح قائمة المتصفح (⋮) في الأعلى.',
          androidStep2: '2. اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
          iframeHint: 'ملاحظة: إذا كنت داخل المعاينة، افتح رابط التطبيق في المتصفح مباشرة لتظهر نافذة التثبيت.',
          close: 'إغلاق',
        }
      : lang === 'en'
        ? {
            btnShort: 'Install',
            btnTitle: 'Install app on Android or iPhone',
            modalTitle: 'Install Vie&Ville App',
            iosStep1: '1. Tap the Share button in Safari.',
            iosStep2: '2. Scroll down and tap "Add to Home Screen".',
            androidStep1: '1. Open the browser menu (⋮).',
            androidStep2: '2. Tap "Install app" or "Add to Home screen".',
            iframeHint: 'Note: If viewing inside an embedded preview, open the app link directly in your phone browser.',
            close: 'Close',
          }
        : {
            btnShort: 'Installer',
            btnTitle: "Installer l'application (Android et iPhone)",
            modalTitle: "Installer l'app Vie&Ville",
            iosStep1: '1. Appuyez sur le bouton Partager dans Safari.',
            iosStep2: '2. Sélectionnez « Sur l’écran d’accueil ».',
            androidStep1: '1. Ouvrez le menu du navigateur (⋮).',
            androidStep2: '2. Appuyez sur « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
            iframeHint: "Note : si vous êtes dans l'aperçu intégré, ouvrez le lien de l'app directement dans Chrome ou Safari.",
            close: 'Fermer',
          };

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={tx.btnTitle}
        aria-label={tx.btnTitle}
        className={
          className ??
          'h-7 px-1.5 sm:px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] sm:text-[11px] font-bold inline-flex items-center gap-1 shadow-xs border border-emerald-800/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3 h-3 shrink-0" />
        <span className="hidden sm:inline">{tx.btnShort}</span>
      </button>

      {guideOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  {isIOS ? <Share className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                </div>
                <h3 className="text-sm font-bold text-slate-900">{tx.modalTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label={tx.close}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-medium">{tx.iosStep1}</p>
                  <p className="font-medium">{tx.iosStep2}</p>
                </>
              ) : (
                <>
                  <p className="font-medium">{tx.androidStep1}</p>
                  <p className="font-medium">{tx.androidStep2}</p>
                  <p className="text-[11px] text-slate-500 pt-1">{tx.iframeHint}</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              {tx.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
