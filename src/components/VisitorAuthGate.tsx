import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Globe2,
  Lock,
  LogOut,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';
import {
  DISPLAY_LANG_OPTIONS,
  getDisplayLanguageOption,
  type DisplayLanguage,
} from '../data/extraLanguages';

interface VisitorAuthGateProps {
  t: Translations;
  lang: Language;
  displayLang?: DisplayLanguage;
  onChangeLang: (lang: Language) => void;
  onChangeDisplayLang?: (code: DisplayLanguage) => void;
  onSignIn: () => Promise<void>;
  /** Step 2 props: when user signed in with Google but hasn't completed/opened account yet */
  step?: 'google_signin' | 'complete_account';
  signedInEmail?: string;
  initialFullName?: string;
  initialPhone?: string;
  onCompleteStep2?: (fullName: string, phone: string) => Promise<void>;
  onSwitchAccount?: () => Promise<void>;
}

const COMPACT_LANGS: { code: Language; short: string; label: string }[] = [
  { code: 'ar', short: 'AR', label: 'العربية' },
  { code: 'fr', short: 'FR', label: 'Français' },
  { code: 'en', short: 'EN', label: 'English' },
];

export function VisitorAuthGate({
  t,
  lang,
  displayLang,
  onChangeLang,
  onChangeDisplayLang,
  onSignIn,
  step = 'google_signin',
  signedInEmail = '',
  initialFullName = '',
  initialPhone = '',
  onCompleteStep2,
  onSwitchAccount,
}: VisitorAuthGateProps) {
  const isArabic = lang === 'ar';
  const isEn = lang === 'en';
  const dir = isArabic ? 'rtl' : 'ltr';
  const [signingIn, setSigningIn] = useState(false);
  const [savingStep2, setSavingStep2] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [langOpen, setLangOpen] = useState(false);
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (initialFullName && !fullName) setFullName(initialFullName);
    if (initialPhone && !phone) setPhone(initialPhone);
  }, [initialFullName, initialPhone, fullName, phone]);

  const activeDisplayLang: DisplayLanguage = displayLang ?? lang;
  const activeLangOption = getDisplayLanguageOption(activeDisplayLang);

  const handleSignInClick = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await onSignIn();
    } catch {
      setErrorMsg(
        isArabic
          ? 'تعذر تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.'
          : isEn
            ? 'Google sign-in failed. Please try again.'
            : 'Échec de connexion avec Google. Veuillez réessayer.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanName = fullName.trim();
    const phoneDigits = phone.replace(/\D/g, '');
    if (cleanName.length < 2) {
      setErrorMsg(
        isArabic
          ? 'يرجى إدخال الاسم الكامل (حرفين على الأقل).'
          : isEn
            ? 'Please enter your full name (at least 2 characters).'
            : 'Veuillez entrer votre nom complet (au moins 2 caractères).'
      );
      return;
    }
    if (phoneDigits.length < 4) {
      setErrorMsg(
        isArabic
          ? 'يرجى إدخال رقم هاتف مكون من 4 أرقام على الأقل.'
          : isEn
            ? 'Please enter a phone number with at least 4 digits.'
            : 'Veuillez saisir un numéro de téléphone d’au moins 4 chiffres.'
      );
      return;
    }
    if (!onCompleteStep2) return;
    setSavingStep2(true);
    try {
      await onCompleteStep2(cleanName, phone.trim());
    } catch {
      setErrorMsg(
        isArabic
          ? 'تعذر حفظ بيانات الحساب. يرجى المحاولة مرة أخرى.'
          : isEn
            ? 'Could not save your account. Please try again.'
            : 'Impossible d’enregistrer le compte. Veuillez réessayer.'
      );
    } finally {
      setSavingStep2(false);
    }
  };

  const handleLangPick = (code: Language) => {
    const opt = DISPLAY_LANG_OPTIONS.find((o) => o.code === code);
    if (onChangeDisplayLang && opt) {
      onChangeDisplayLang(opt.code);
    } else {
      onChangeLang(code);
    }
    setLangOpen(false);
  };

  const isStep2 = step === 'complete_account';

  return (
    <div
      dir={dir}
      className={`min-h-screen flex flex-col justify-between transition-colors ${
        isStep2 && !darkMode
          ? 'bg-gradient-to-br from-slate-100 via-indigo-50 to-purple-50 text-slate-900'
          : 'bg-gradient-to-br from-[#0b1530] via-[#1b1c4b] to-[#2e104d] text-white'
      }`}
    >
      {/* Top Bar: App Logo & Name on Left, Language Selector (AR / FR / EN) on Right */}
      <header className="w-full max-w-5xl mx-auto px-4 py-3.5 sm:py-4 flex items-center justify-between gap-3 shrink-0">
        <div dir="ltr" className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center border shadow-sm shrink-0 ${
              isStep2 && !darkMode
                ? 'bg-white text-indigo-700 border-indigo-200'
                : 'bg-white/10 text-white border-white/20'
            }`}
          >
            <Globe2 className={`w-5 h-5 ${isStep2 && !darkMode ? 'text-indigo-600' : 'text-indigo-300'}`} />
          </span>
          <div className="min-w-0 text-start">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight font-display truncate">
              {t.brandName}
            </h1>
            <p
              className={`text-[10.5px] truncate hidden sm:block ${
                isStep2 && !darkMode ? 'text-slate-600' : 'text-indigo-200/80'
              }`}
            >
              {isArabic
                ? 'فضاء آمن وموثّق'
                : isEn
                  ? 'Secure verified space'
                  : 'Espace sécurisé et vérifié'}
            </p>
          </div>
        </div>

        <div dir="ltr" className="flex items-center gap-1.5 shrink-0">
          {isStep2 && (
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Light mode' : 'Dark mode'}
              className={`h-8 w-8 rounded-lg inline-flex items-center justify-center border transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-white/10 hover:bg-white/20 text-amber-300 border-white/20'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          {/* Compact AR / FR / EN Language Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((prev) => !prev)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border shadow-xs cursor-pointer transition-colors ${
                isStep2 && !darkMode
                  ? 'bg-white hover:bg-slate-50 text-slate-900 border-slate-300'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <span>{activeLangOption.short}</span>
              <ChevronDown className="w-3 h-3 opacity-80" />
            </button>

            {langOpen && (
              <div
                role="listbox"
                className="absolute right-0 mt-1 w-32 bg-white text-slate-900 border border-slate-200 rounded-xl shadow-2xl py-1 z-50 text-xs overflow-hidden"
              >
                {COMPACT_LANGS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleLangPick(opt.code)}
                    className={`w-full px-3 py-1.5 flex items-center justify-between text-start cursor-pointer hover:bg-slate-100 ${
                      lang === opt.code ? 'font-bold text-indigo-700 bg-indigo-50' : ''
                    }`}
                  >
                    <span>{opt.label}</span>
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

      {/* Main Centered Gate Card */}
      <main className="w-full max-w-md mx-auto px-4 py-6 flex-1 flex flex-col justify-center items-center">
        {!isStep2 ? (
          /* STEP 1: Mandatory Google Sign-In */
          <div className="w-full bg-white text-slate-900 rounded-[28px] shadow-2xl border border-white/30 p-6 sm:p-8 space-y-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <ShieldCheck className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                {isArabic
                  ? 'تسجيل الدخول إجباري للوصول إلى التطبيق'
                  : isEn
                    ? 'Sign in is mandatory to access the app'
                    : 'Connexion obligatoire pour accéder à l’application'}
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-sm mx-auto">
                {isArabic
                  ? 'لا تُفتح أي ملفات أو صفحات قبل إتمام تسجيل الدخول بحساب Google وتأكيد حسابك الشخصي.'
                  : isEn
                    ? 'No files or pages are shown until you sign in with Google and complete your personal account.'
                    : 'Aucun fichier ni page n’est accessible avant la connexion Google et l’ouverture de votre compte personnel.'}
              </p>
            </div>

            {/* «فضاء آمن» Badge */}
            <div className="flex justify-center">
              <span className="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200/80 inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-800">
                <Lock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>
                  {isArabic ? 'فضاء آمن' : isEn ? 'Secure Space' : 'Espace sécurisé'}
                </span>
              </span>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Dark «المتابعة باستخدام Google» Button */}
            <div className="pt-1">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleSignInClick}
                className="w-full h-12 px-4 rounded-xl bg-slate-950 hover:bg-slate-900 active:scale-[0.99] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all cursor-pointer disabled:opacity-50"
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
                    ? isArabic
                      ? 'جاري تسجيل الدخول...'
                      : isEn
                        ? 'Signing in...'
                        : 'Connexion en cours...'
                    : isArabic
                      ? 'المتابعة باستخدام Google'
                      : isEn
                        ? 'Continue with Google'
                        : 'Continuer avec Google'}
                </span>
              </button>
            </div>

            {/* Privacy Footer inside card */}
            <p className="text-[11px] text-slate-500 leading-normal pt-1 border-t border-slate-100">
              {isArabic
                ? 'خصوصيتك محمية: لا تتم مشاركة بياناتك مع أي جهة خارجية. الخطوة التالية هي فتح حسابك الشخصي.'
                : isEn
                  ? 'Your privacy is protected. Your data is never shared with third parties. Next step: open your personal account.'
                  : 'Votre confidentialité est protégée. Aucune donnée partagée. Étape suivante : ouvrir votre compte personnel.'}
            </p>
          </div>
        ) : (
          /* STEP 2: Complete & Open Personal Account (Dark & Light Compatible) */
          <form
            onSubmit={handleStep2Submit}
            className={`w-full rounded-[28px] shadow-2xl border p-6 sm:p-7 space-y-4 transition-colors ${
              darkMode
                ? 'bg-slate-900 text-white border-white/15'
                : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-md">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold text-indigo-500 uppercase tracking-wide">
                    {isArabic ? 'الخطوة 2 من 2' : isEn ? 'Step 2 of 2' : 'Étape 2 sur 2'}
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold truncate">
                    {isArabic
                      ? 'إكمال وفتح الحساب الشخصي'
                      : isEn
                        ? 'Complete your personal account'
                        : 'Ouvrir votre compte personnel'}
                  </h2>
                </div>
              </div>
            </div>

            <p className={`text-xs leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {isArabic
                ? 'أدخل اسمك الكامل ورقم هاتفك (4 أرقام على الأقل) لفتح التطبيق وتأمين حسابك.'
                : isEn
                  ? 'Enter your full name and phone number (at least 4 digits) to open your account.'
                  : 'Renseignez votre nom complet et votre téléphone (4 chiffres minimum) pour ouvrir votre compte.'}
            </p>

            <div className="space-y-3">
              {/* Full Name */}
              <div className="space-y-1">
                <label
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>{isArabic ? 'الاسم الكامل' : isEn ? 'Full Name' : 'Nom complet'}</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isArabic ? 'الاسم والنسب' : isEn ? 'Your full name' : 'Votre nom complet'}
                  className={`w-full h-11 px-3.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                    darkMode
                      ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                  }`}
                />
              </div>

              {/* Phone (min 4 digits) */}
              <div className="space-y-1">
                <label
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span>
                    {isArabic
                      ? 'رقم الهاتف (4 أرقام على الأقل)'
                      : isEn
                        ? 'Phone number (min 4 digits)'
                        : 'Téléphone (4 chiffres min.)'}
                  </span>
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={isArabic ? '+212 6...' : '+33 6...'}
                  className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                    darkMode
                      ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white'
                  }`}
                />
              </div>

              {/* Email auto-filled from Google */}
              <div className="space-y-1">
                <label
                  className={`flex items-center gap-1.5 text-xs font-bold ${
                    darkMode ? 'text-slate-200' : 'text-slate-700'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>
                    {isArabic
                      ? 'البريد الإلكتروني (من Google)'
                      : isEn
                        ? 'Email (from Google)'
                        : 'E-mail (Google)'}
                  </span>
                </label>
                <input
                  type="email"
                  readOnly
                  dir="ltr"
                  value={signedInEmail}
                  className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono cursor-not-allowed ${
                    darkMode
                      ? 'bg-slate-800/70 border-slate-700 text-emerald-300'
                      : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  }`}
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs text-rose-500 font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={savingStep2}
                className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md transition-opacity cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {savingStep2
                    ? '...'
                    : isArabic
                      ? 'فتح الحساب والدخول للتطبيق'
                      : isEn
                        ? 'Open account & enter app'
                        : 'Ouvrir le compte et entrer'}
                </span>
              </button>

              {onSwitchAccount && (
                <button
                  type="button"
                  onClick={() => void onSwitchAccount()}
                  className={`w-full h-10 px-4 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-slate-800 hover:bg-rose-950/60 text-slate-200 hover:text-rose-200 border-slate-700'
                      : 'bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200 hover:border-rose-200'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isArabic
                      ? 'تبديل الحساب / خروج'
                      : isEn
                        ? 'Switch account / Sign out'
                        : 'Changer de compte / Déconnexion'}
                  </span>
                </button>
              )}
            </div>
          </form>
        )}
      </main>

      {/* Footer */}
      <footer
        className={`w-full max-w-5xl mx-auto px-4 py-3 text-center text-xs shrink-0 ${
          isStep2 && !darkMode ? 'text-slate-500' : 'text-indigo-200/70'
        }`}
      >
        <p className="font-mono text-[10.5px]">
          Vie&Ville · {isArabic ? 'خصوصية وأمان' : isEn ? 'Privacy & Security' : 'Confidentialité & Sécurité'}
        </p>
      </footer>
    </div>
  );
}
