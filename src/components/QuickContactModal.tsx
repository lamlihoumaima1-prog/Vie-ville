import { useState } from 'react';
import { ClipboardPaste, Mail, Phone, PhoneCall, Send, X } from 'lucide-react';
import type { Language } from '../types';
import type { Translations } from '../data/i18n';

interface QuickContactModalProps {
  t: Translations;
  lang: Language;
  onClose: () => void;
}

const APP_SUPPORT_EMAIL = 'elbyadi@hotmail.com';

export function QuickContactModal({ t, lang, onClose }: QuickContactModalProps) {
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [phoneValue, setPhoneValue] = useState('');
  const [emailValue, setEmailValue] = useState('');
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';

  const cleanPhone = phoneValue.trim().replace(/[^\d+]/g, '');
  const cleanEmail = emailValue.trim();

  const handlePaste = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) return;
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return;
      if (mode === 'phone') {
        setPhoneValue(text);
      } else {
        setEmailValue(text);
      }
    } catch {
      // Clipboard read may be denied by browser permissions; user can paste manually
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/25 flex items-start justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.contactTitle}
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-blue-200 rounded-xl shadow-xl overflow-hidden mt-1"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-100 bg-blue-50/70">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
            {t.contactTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeForm}
            className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3">
          {/* Choice buttons: Phone vs Email */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setMode('phone')}
              className={`h-8 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'phone'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{t.contactPhoneTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('email')}
              className={`h-8 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'email'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{t.contactEmailTab}</span>
            </button>
          </div>

          {mode === 'phone' ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="tel"
                  inputMode="tel"
                  autoFocus
                  value={phoneValue}
                  onChange={(e) => setPhoneValue(e.target.value)}
                  placeholder={t.contactPhonePlaceholder}
                  className="flex-1 min-w-0 h-9 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handlePaste()}
                  className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{t.contactPaste}</span>
                </button>
              </div>

              {cleanPhone ? (
                <a
                  href={`tel:${cleanPhone}`}
                  className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>
                    {t.emergencyCallNow} · {cleanPhone}
                  </span>
                </a>
              ) : (
                <div className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 text-slate-400 text-xs font-bold select-none">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{t.emergencyCallNow}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="email"
                  autoFocus
                  value={emailValue}
                  onChange={(e) => setEmailValue(e.target.value)}
                  placeholder={t.contactEmailPlaceholder}
                  className="flex-1 min-w-0 h-9 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handlePaste()}
                  className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0 cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>{t.contactPaste}</span>
                </button>
              </div>

              {cleanEmail ? (
                <a
                  href={`mailto:${cleanEmail}`}
                  className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="truncate">{t.contactSendEmail}</span>
                </a>
              ) : (
                <div className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 text-slate-400 text-xs font-bold select-none">
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.contactSendEmail}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setEmailValue(APP_SUPPORT_EMAIL)}
                className="w-full text-[11px] font-medium text-slate-600 hover:text-blue-700 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>{t.contactAppEmailHint}</span>
                <span className="font-semibold underline">{APP_SUPPORT_EMAIL}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
