import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Mail,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  generateBarcodeToken,
  loadGuardConfig,
  saveBarcodePass,
  setBarcodeEnabled,
  type GuardConfig,
  type GuardLang,
} from '../utils/smartGuardPin';

interface BarcodePassCardProps {
  lang: GuardLang;
  userEmail?: string;
  compact?: boolean;
  onConfigChanged?: (next: GuardConfig) => void;
}

/** Deterministic pseudo-barcode bars SVG from token string (no external dependency) */
function renderBarcodeBars(token: string): number[] {
  const bars: number[] = [2, 1, 2];
  for (let i = 0; i < token.length; i += 1) {
    const code = token.charCodeAt(i);
    bars.push((code % 3) + 1);
    bars.push(((code >> 2) % 2) + 1);
  }
  bars.push(2, 1, 2);
  return bars;
}

export function BarcodePassCard({
  lang,
  userEmail = '',
  compact = true,
  onConfigChanged,
}: BarcodePassCardProps) {
  const [config, setConfig] = useState<GuardConfig>(() => loadGuardConfig());
  const [activeToken, setActiveToken] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const isAr = lang === 'ar';
  const isEn = lang === 'en';
  const hasBarcode = Boolean(config.barcodeHash);
  const isEnabled = Boolean(config.barcodeEnabled && hasBarcode);

  const bars = useMemo(
    () => (activeToken ? renderBarcodeBars(activeToken) : []),
    [activeToken]
  );
  const totalBarWidth = useMemo(
    () => bars.reduce((sum, w) => sum + w + 1, 0),
    [bars]
  );

  const mailtoHref = useMemo(() => {
    if (!activeToken) return '#';
    const subject = encodeURIComponent(
      isAr
        ? 'نسخة احتياطية - كود بار فتح تطبيق Vie&Ville'
        : isEn
          ? 'Backup - Vie&Ville Unlock Barcode Pass'
          : 'Sauvegarde - Code-barres Vie&Ville'
    );
    const body = encodeURIComponent(
      isAr
        ? `احتفظ بهذا الكود في مكان آمن لفتح تطبيق Vie&Ville:\n\n${activeToken}\n\nتنبيه: لا تشاركه مع أي شخص. إذا فقدته يمكنك إعادة توليده من شاشة القفل عبر التحقق بحساب Google.`
        : isEn
          ? `Keep this unlock code safe for Vie&Ville:\n\n${activeToken}\n\nWarning: Do not share it. If lost, recover it on the lock screen using your Google account.`
          : `Conservez ce code en lieu sûr pour déverrouiller Vie&Ville :\n\n${activeToken}\n\nAttention : ne le partagez pas. En cas de perte, récupérez-le depuis l’écran de verrouillage avec votre compte Google.`
    );
    const target = userEmail.trim() ? encodeURIComponent(userEmail.trim()) : '';
    return `mailto:${target}?subject=${subject}&body=${body}`;
  }, [activeToken, userEmail, isAr, isEn]);

  const handleGenerateAndSave = async (enableImmediately = true) => {
    setBusy(true);
    setFeedback(null);
    try {
      const nextToken = generateBarcodeToken();
      const updated = await saveBarcodePass(nextToken, enableImmediately);
      setConfig(updated);
      setActiveToken(nextToken);
      onConfigChanged?.(updated);
      setFeedback({
        type: 'ok',
        text: isAr
          ? 'تم توليد كود بار جديد وحفظه مشفّراً. انسخه أو أرسله لبريدك الآن.'
          : isEn
            ? 'New barcode generated & saved hashed. Copy or email it now.'
            : 'Nouveau code-barres généré et chiffré. Copiez-le ou envoyez-le par e-mail.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEnabled = () => {
    setFeedback(null);
    if (!hasBarcode && !isEnabled) {
      void handleGenerateAndSave(true);
      return;
    }
    const updated = setBarcodeEnabled(!isEnabled);
    setConfig(updated);
    onConfigChanged?.(updated);
    setFeedback({
      type: 'ok',
      text: !isEnabled
        ? isAr
          ? 'تم تفعيل اشتراط كود البار لفتح التطبيق.'
          : isEn
            ? 'Barcode pass is now required to unlock.'
            : 'Le code-barres est maintenant requis pour ouvrir.'
        : isAr
          ? 'تم تعطيل اشتراط كود البار.'
          : isEn
            ? 'Barcode pass requirement disabled.'
            : 'Exigence du code-barres désactivée.',
    });
  };

  const handleCopy = async () => {
    if (!activeToken) return;
    try {
      await navigator.clipboard.writeText(activeToken);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  return (
    <div
      className={`rounded-xl border border-indigo-200 bg-indigo-50/40 ${
        compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <QrCode className="w-4 h-4 text-indigo-700 shrink-0" />
          <span className="text-xs font-bold text-indigo-950 truncate">
            {isAr
              ? 'كود البار / QR لفتح القفل'
              : isEn
                ? 'Barcode / QR Unlock Pass'
                : 'Pass Code-barres / QR'}
          </span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleToggleEnabled}
          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer shrink-0 ${
            isEnabled
              ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          {isEnabled
            ? isAr
              ? 'مفعّل ✓'
              : isEn
                ? 'Active ✓'
                : 'Activé ✓'
            : isAr
              ? 'تفعيل'
              : isEn
                ? 'Enable'
                : 'Activer'}
        </button>
      </div>

      {/* Warning banner */}
      <div className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10.5px] text-amber-950 leading-snug">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
        <span>
          {isAr
            ? 'تحذير: احتفظ بنسخة من كود البار في بريدك أو مكان آمن. عند فقدانه يمكنك استرجاعه وتوليد كود جديد من شاشة القفل عبر التحقق بحساب Google.'
            : isEn
              ? 'Warning: Save a backup of your barcode. If lost, recover and regenerate a new code on the lock screen via Google verification.'
              : 'Attention : sauvegardez une copie de votre code-barres. En cas de perte, générez-en un nouveau depuis l’écran de verrouillage via Google.'}
        </span>
      </div>

      {/* Active token preview when newly generated */}
      {activeToken ? (
        <div className="p-2.5 rounded-lg bg-white border border-indigo-200 space-y-2">
          <div className="flex justify-center bg-white py-1.5 rounded border border-slate-200 overflow-hidden">
            <svg
              viewBox={`0 0 ${Math.max(totalBarWidth, 60)} 38`}
              className="h-9 w-full max-w-[240px]"
              aria-label={activeToken}
            >
              {(() => {
                let x = 0;
                return bars.map((w, idx) => {
                  const el = (
                    <rect
                      key={`${idx}-${x}`}
                      x={x}
                      y={2}
                      width={w}
                      height={34}
                      fill={idx % 2 === 0 ? '#0f172a' : 'transparent'}
                    />
                  );
                  x += w + 1;
                  return el;
                });
              })()}
            </svg>
          </div>
          <div dir="ltr" className="text-center font-mono text-xs font-extrabold tracking-wider text-slate-900 select-all">
            {activeToken}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="h-8 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copied
                  ? isAr
                    ? 'تم النسخ'
                    : isEn
                      ? 'Copied'
                      : 'Copié'
                  : isAr
                    ? 'نسخ الكود'
                    : isEn
                      ? 'Copy code'
                      : 'Copier'}
              </span>
            </button>
            <a
              href={mailtoHref}
              className="h-8 px-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {isAr ? 'إرسال لبريدي' : isEn ? 'Email backup' : 'Envoyer par e-mail'}
              </span>
            </a>
          </div>
        </div>
      ) : (
        hasBarcode && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-100 text-[11px]">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr ? 'كود بار مسجّل' : isEn ? 'Barcode saved' : 'Code-barres actif'}
              </span>
            </span>
            <span dir="ltr" className="font-mono text-slate-500 text-[10px]">
              {config.barcodeTokenPreview || 'VV-••••-••••'}
            </span>
          </div>
        )
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleGenerateAndSave(true)}
        className="w-full h-8 px-3 rounded-lg bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-300 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${busy ? 'animate-spin' : ''}`} />
        <span>
          {hasBarcode
            ? isAr
              ? 'توليد كود بار جديد (وتحديث الحفظ)'
              : isEn
                ? 'Regenerate new barcode'
                : 'Régénérer un code-barres'
            : isAr
              ? 'توليد كود بار وحفظه الآن'
              : isEn
                ? 'Generate & save barcode'
                : 'Générer et enregistrer'}
        </span>
      </button>

      {feedback && (
        <p
          className={`text-[10.5px] font-semibold ${
            feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
