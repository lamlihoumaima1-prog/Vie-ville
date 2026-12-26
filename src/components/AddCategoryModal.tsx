import { useState } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_LIMITS,
  type CategoryColorKey,
  type CategoryColumn,
  type CategoryIconName,
} from '../types';
import { COLOR_PALETTE, CUSTOM_ICON_CHOICES } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import type { Translations } from '../data/i18n';

interface AddCategoryModalProps {
  t: Translations;
  column: CategoryColumn;
  isSignedIn: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onCreate: (payload: {
    column: CategoryColumn;
    label: string;
    colorKey: CategoryColorKey;
    iconName: Exclude<CategoryIconName, 'LayoutGrid'>;
  }) => Promise<void>;
}

export function AddCategoryModal({
  t,
  column,
  isSignedIn,
  onClose,
  onSignIn,
  onCreate,
}: AddCategoryModalProps) {
  const [label, setLabel] = useState('');
  const [colorKey, setColorKey] = useState<CategoryColorKey>(
    column === 'left' ? 'teal' : 'cyan'
  );
  const [iconName, setIconName] = useState<Exclude<CategoryIconName, 'LayoutGrid'>>(
    column === 'left' ? 'Heart' : 'Store'
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedColor = COLOR_PALETTE.find((c) => c.key === colorKey) ?? COLOR_PALETTE[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = label.trim();
    if (trimmed.length < FIELD_LIMITS.categoryLabelMin || trimmed.length > FIELD_LIMITS.categoryLabelMax) {
      setError(t.customCategoryErrName);
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({ column, label: trimmed, colorKey, iconName });
      onClose();
    } catch {
      setError(t.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={column === 'left' ? t.addCategoryLeftTitle : t.addCategoryRightTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 bg-white">
          <h3 className="text-base font-bold text-slate-900">
            {column === 'left' ? t.addCategoryLeftTitle : t.addCategoryRightTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            aria-label={t.closeForm}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4">
          {!isSignedIn ? (
            <div className="py-5 space-y-4 text-center">
              <p className="text-sm text-slate-600">{t.customCategorySignInHint}</p>
              <button
                type="button"
                onClick={async () => {
                  await onSignIn();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>{t.continueWithGoogle}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Live Preview */}
              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <span
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${selectedColor.softBgClass} ${selectedColor.iconColorClass}`}
                >
                  <CategoryIcon name={iconName} className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold text-slate-800 truncate">
                  {label.trim() || t.customCategoryNamePlaceholder.replace(/^Ex:\s*/i, '').split(',')[0]}
                </span>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.customCategoryNameLabel}
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  maxLength={FIELD_LIMITS.categoryLabelMax}
                  placeholder={t.customCategoryNamePlaceholder}
                  required
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-500 outline-none"
                />
              </div>

              {/* Color picker */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.customCategoryColorLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setColorKey(opt.key)}
                      className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${opt.swatchClass} ${
                        colorKey === opt.key
                          ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                          : 'hover:scale-105 opacity-85 hover:opacity-100'
                      }`}
                      aria-label={opt.key}
                    />
                  ))}
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.customCategoryIconLabel}
                </span>
                <div className="grid grid-cols-8 gap-1.5">
                  {CUSTOM_ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIconName(ic)}
                      className={`h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                        iconName === ic
                          ? `${selectedColor.activeClass}`
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                      aria-label={ic}
                    >
                      <CategoryIcon name={ic} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {t.cancelButton}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? t.customCategorySaving : t.customCategorySave}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
