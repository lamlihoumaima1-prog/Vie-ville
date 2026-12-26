import { useState } from 'react';
import {
  ChevronDown,
  Globe2,
  Lock,
} from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';
import {
  DISPLAY_LANG_OPTIONS,
  getDisplayLanguageOption,
  type DisplayLanguage,
} from '../data/extraLanguages';
import { PWAInstallButton } from './PWAInstallButton';

interface VisitorAuthGateProps {
  t: Translations;
  lang: Language;
  displayLang?: DisplayLanguage;
  onChangeLang: (lang: Language) => void;
  onChangeDisplayLang?: (code: DisplayLanguage) => void;
  onSignIn: () => Promise<void>;
}

export function VisitorAuthGate({
  t,
  lang,
  displayLang,
  onChangeLang,
  onChangeDisplayLang,
  onSignIn,
}: VisitorAuthGateProps) {
  const isArabic = lang === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [langOpen, setLangOpen] = useState(false);

  const activeDisplayLang: DisplayLanguage = displayLang ?? lang;
  const activeLangOption = getDisplayLanguageOption(activeDisplayLang);

  const handleSignInClick = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await onSignIn();
    } catch {
      setErrorMsg(
        lang === 'ar'
          ? 'تعذر تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.'
          : lang === 'en'
            ? 'Sign in failed. Please try again.'
            : 'Échec de connexion. Veuillez réessayer.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white flex flex-col justify-between"
    >
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-4 py-3 sm:py-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white/10 text-white flex items-center justify-center border border-white/20 shadow-sm shrink-0">
            <Globe2 className="w-4.5 h-4.5 text-blue-400" />
          </span>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-white font-display truncate">
              {t.brandName}
            </h1>
            <p className="text-[10px] text-slate-300 truncate hidden sm:block">
              {lang === 'ar'
                ? 'منصة المدينة والخدمات المحلية'
                : 'Plateforme locale et services de proximité'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton lang={lang} />
          {/* Language Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              className="h-8 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 border border-white/20 shadow-xs cursor-pointer transition-colors"
            >
              <span>{activeLangOption.short}</span>
              <ChevronDown className="w-3 h-3 text-slate-300" />
            </button>

            {langOpen && (
              <div
                role="listbox"
                className="absolute end-0 mt-1 w-36 max-h-60 overflow-y-auto bg-white text-slate-900 border border-slate-200 rounded-lg shadow-2xl py-1 z-50 text-xs"
              >
                {DISPLAY_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      if (onChangeDisplayLang) {
                        onChangeDisplayLang(opt.code);
                      } else {
                        onChangeLang(opt.baseLang);
                      }
                      setLangOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 flex items-center justify-between text-start cursor-pointer hover:bg-slate-100 ${
                      activeDisplayLang === opt.code ? 'font-bold text-blue-700 bg-blue-50' : ''
                    }`}
                  >
                    <span>{opt.full}</span>
                    <span className="text-[10px] text-slate-400 font-mono font-bold">
                      {opt.short}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Gate Card */}
      <main className="w-full max-w-md mx-auto px-4 py-6 flex-1 flex flex-col justify-center items-center">
        <div className="w-full bg-white/95 backdrop-blur-md text-slate-900 rounded-3xl shadow-2xl border border-white/20 p-5 sm:p-7 space-y-4 text-center animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Globe2 className="w-9 h-9" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              {lang === 'ar'
                ? 'تسجيل الدخول إلزامي للاستخدام والتصفح'
                : lang === 'en'
                  ? 'Sign in required to access and browse'
                  : 'Connexion obligatoire pour accéder à l’application'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-sm mx-auto">
              {lang === 'ar'
                ? 'لحماية مجتمع المدينة ومنع الحسابات الوهمية والمزورة، يجب تسجيل الدخول بحسابك أولاً قبل الدخول لاستعراض الخدمات والمنشورات.'
                : lang === 'en'
                  ? 'To protect the local community and ensure security, please sign in with your account to access listings and services.'
                  : 'Pour protéger la ville et garantir la sécurité des échanges, veuillez vous connecter pour voir les annonces et services.'}
            </p>
          </div>

          {/* Value Badge */}
          <div className="flex justify-center pt-1 text-[11px] font-semibold text-slate-700">
            <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 inline-flex items-center gap-1.5 justify-center">
              <Lock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{lang === 'ar' ? 'بيئة موثقة وآمنة' : 'Espace sécurisé'}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Prominent Google Sign-in Button */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignInClick}
              className="w-full h-11 px-4 rounded-xl bg-slate-950 hover:bg-slate-900 active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-50"
            >
              {signingIn ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>
                {signingIn
                  ? lang === 'ar'
                    ? 'جاري تسجيل الدخول...'
                    : 'Connexion en cours...'
                  : lang === 'ar'
                    ? 'المتابعة والتسجيل باستخدام Google'
                    : 'Continuer avec Google'}
              </span>
            </button>
          </div>

          <p className="text-[10.5px] text-slate-500 leading-normal pt-1">
            {lang === 'ar'
              ? 'بالتسجيل فإنك توافق على ميثاق استخدام المدينة والمنشورات الحقيقية الموثقة.'
              : 'En vous connectant, vous acceptez la charte d’authenticité et de respect de la communauté.'}
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl mx-auto px-4 py-3 text-center text-xs text-slate-400 shrink-0">
        <p className="font-mono text-[10.5px]">
          Vie&Ville · {t.brandName}
        </p>
      </footer>
    </div>
  );
}
