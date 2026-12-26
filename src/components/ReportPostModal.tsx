import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { FIELD_LIMITS, type LocalPost, type ReportReason } from '../types';
import type { Translations } from '../data/i18n';

interface ReportPostModalProps {
  t: Translations;
  post: LocalPost;
  isSignedIn: boolean;
  onClose: () => void;
  onOpenAccount: () => void;
  onSubmitReport: (post: LocalPost, reason: ReportReason, details: string) => Promise<void>;
}

export function ReportPostModal({
  t,
  post,
  isSignedIn,
  onClose,
  onOpenAccount,
  onSubmitReport,
}: ReportPostModalProps) {
  const [reason, setReason] = useState<ReportReason>('illegal_violence');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isSignedIn) {
      setError(t.reportSignInRequired);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitReport(post, reason, details.trim().slice(0, FIELD_LIMITS.reportDetailsMax));
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const reasons: Array<{ id: ReportReason; label: string }> = [
    { id: 'illegal_violence', label: t.reportReasonIllegalViolence },
    { id: 'fraud_siret', label: t.reportReasonFraudSiret },
    { id: 'minor_protection', label: t.reportReasonMinorProtection },
    { id: 'other_violation', label: t.reportReasonOther },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.reportModalTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">{t.reportModalTitle}</h3>
              <p className="text-[11px] text-slate-500 leading-snug">{t.reportModalSubtitle}</p>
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

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 truncate">
            {post.title}
          </div>

          {!isSignedIn ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-700 leading-relaxed">{t.reportSignInRequired}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  {t.cancelButton}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccount();
                  }}
                  className="h-9 px-4 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  {t.continueWithGoogle}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold text-slate-700">
                  {t.reportReasonLabel}
                </span>
                <div className="space-y-1.5">
                  {reasons.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        reason === opt.id
                          ? 'border-amber-400 bg-amber-50/70 text-slate-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        checked={reason === opt.id}
                        onChange={() => setReason(opt.id)}
                        className="mt-0.5 accent-amber-600 shrink-0"
                      />
                      <span className="leading-snug">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  {t.reportDetailsLabel}
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={FIELD_LIMITS.reportDetailsMax}
                  placeholder={t.reportDetailsPlaceholder}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-amber-500 outline-none resize-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  {t.cancelButton}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 text-xs font-bold text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? t.reportSubmitting : t.reportSubmit}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
