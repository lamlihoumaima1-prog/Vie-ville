import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { FIELD_LIMITS, type Language, type UserReminder } from '../types';
import type { Translations } from '../data/i18n';
import { VoiceMicButton } from './VoiceMicButton';
import {
  ADVANCE_NOTICE_MINUTES,
  formatAdvanceTimeOption,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  testAppointmentAlarmSound,
} from '../utils/appointmentAlarm';
import { exportReminderToIcs, getGoogleCalendarLink } from '../utils/calendarExport';

interface RemindersModalProps {
  t: Translations;
  lang: Language;
  isSignedIn: boolean;
  reminders: UserReminder[];
  initialDraftText?: string;
  onClose: () => void;
  onOpenAccount: () => void;
  onVoiceError?: (message: string) => void;
  onAdd: (text: string, dateTime: string, notifyBeforeMinutes: number) => Promise<void>;
  onToggleDone: (reminder: UserReminder) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatDateTimeDisplay(value: string, lang: Language): string {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return value;
  const locale = lang === 'ar' ? 'ar-MA' : lang === 'en' ? 'en-US' : 'fr-FR';
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(dt);
  } catch {
    return value.replace('T', ' ');
  }
}

export function speakReminderText(text: string, lang: Language) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}

export function RemindersModal({
  t,
  lang,
  isSignedIn,
  reminders,
  initialDraftText = '',
  onClose,
  onOpenAccount,
  onVoiceError,
  onAdd,
  onToggleDone,
  onDelete,
}: RemindersModalProps) {
  const [draftText, setDraftText] = useState(initialDraftText);
  const [dateTime, setDateTime] = useState('');
  const [advanceMinutes, setAdvanceMinutes] = useState<number>(30); // Default to 30 min before
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notifPermission, setNotifPermission] = useState<'granted' | 'denied' | 'default' | 'unsupported'>(
    getNotificationPermissionStatus
  );
  const [testingChime, setTestingChime] = useState(false);
  const inputDir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    if (initialDraftText) {
      setDraftText(initialDraftText);
    }
  }, [initialDraftText]);

  const handleRequestNotif = async () => {
    const granted = await requestNotificationPermission();
    setNotifPermission(granted ? 'granted' : 'denied');
    if (granted) {
      testAppointmentAlarmSound();
    }
  };

  const [calToast, setCalToast] = useState<string | null>(null);

  const handleTestChime = () => {
    setTestingChime(true);
    testAppointmentAlarmSound();
    setTimeout(() => setTestingChime(false), 2500);
  };

  const handleExportCalendar = (item: UserReminder) => {
    const ok = exportReminderToIcs(item);
    if (ok) {
      setCalToast(t.remindersCalendarExportToast);
      setTimeout(() => setCalToast(null), 4000);
    }
  };

  const sortedReminders = [...reminders].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    if (a.dateTime && b.dateTime) return a.dateTime.localeCompare(b.dateTime);
    if (a.dateTime) return -1;
    if (b.dateTime) return 1;
    return b.createdAtMs - a.createdAtMs;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = draftText.trim().slice(0, FIELD_LIMITS.reminderTextMax);
    if (!trimmed) {
      setError(t.remindersPlaceholder);
      return;
    }
    setSaving(true);
    try {
      await onAdd(
        trimmed,
        dateTime.slice(0, FIELD_LIMITS.reminderDateTimeMax),
        dateTime ? advanceMinutes : 0
      );
      setDraftText('');
      setDateTime('');
    } catch {
      setError(t.errGeneric);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.remindersTitle}
      dir={inputDir}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] sm:max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate leading-tight">
                {t.remindersTitle}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                {lang === 'ar'
                  ? 'رنين الهاتف والتنبيه المسبق قبل الموعد بنصف ساعة أو ساعة'
                  : 'Sonnerie et alerte avant le rendez-vous (30 min / 1 h)'}
              </p>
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

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          {!isSignedIn ? (
            <div className="py-6 space-y-3 text-center">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {t.remindersSignInHint}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccount();
                }}
                className="h-10 px-5 text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 rounded-xl transition-colors cursor-pointer"
              >
                {t.continueWithGoogle}
              </button>
            </div>
          ) : (
            <>
              {/* Notification & Ringing Setup Banner */}
              <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-950">
                      {notifPermission === 'granted'
                        ? t.remindersNotifEnabledBadge
                        : lang === 'ar'
                          ? 'تفعيل رنين الهاتف ورسائل التنبيه'
                          : 'Activer la sonnerie et alertes'}
                    </div>
                    <div className="text-[11px] text-amber-800/80">
                      {lang === 'ar'
                        ? 'يرن الهاتف ويرسل رسالة قبل الموعد بساعة أو نصف ساعة'
                        : 'Le téléphone sonne et envoie un rappel avant le RDV'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={handleRequestNotif}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {t.remindersEnableNotifBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleTestChime}
                    title={t.remindersTestAlarmBtn}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${testingChime ? 'text-amber-600 animate-pulse' : ''}`} />
                    <span>{t.remindersTestAlarmBtn}</span>
                  </button>
                </div>
              </div>

              {calToast && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-150">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{calToast}</span>
                </div>
              )}

              {/* Add New Reminder Form */}
              <form
                onSubmit={handleSubmit}
                className="p-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-3"
              >
                {/* Text and Voice Dictation */}
                <div className="flex items-center bg-white border border-indigo-300 rounded-xl overflow-hidden h-11 focus-within:ring-2 focus-within:ring-indigo-300">
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    maxLength={FIELD_LIMITS.reminderTextMax}
                    placeholder={t.remindersPlaceholder}
                    className="flex-1 min-w-0 h-full px-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 bg-transparent outline-none"
                  />
                  <VoiceMicButton
                    lang={lang}
                    t={t}
                    onTranscript={(spoken) => {
                      setDraftText((prev) =>
                        prev.trim() ? `${prev.trim()} ${spoken}` : spoken
                      );
                      setError('');
                    }}
                    onError={onVoiceError}
                    className="border-s border-slate-200"
                  />
                </div>

                {/* Date & Time Picker */}
                <div>
                  <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                    {t.remindersDateTimeLabel}
                  </label>
                  <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-white border border-indigo-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-400 outline-none font-mono"
                  />
                </div>

                {/* Advance Ringing / Notification Time Selector (30 min / 1 h choice) */}
                {dateTime && (
                  <div className="space-y-1.5 p-2.5 rounded-xl bg-white border border-indigo-200">
                    <label className="block text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{t.remindersAdvanceNoticeLabel}</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {ADVANCE_NOTICE_MINUTES.map((mins) => {
                        const isSelected = advanceMinutes === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => setAdvanceMinutes(mins)}
                            className={`px-2 py-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer text-center ${
                              isSelected
                                ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                                : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            {mins === 0
                              ? lang === 'ar'
                                ? 'في نفس الوقت'
                                : 'À l’heure exacte'
                              : mins === 30
                                ? lang === 'ar'
                                  ? '⭐ قبل نصف ساعة (30 د)'
                                  : '⭐ 30 min avant'
                                : mins === 60
                                  ? lang === 'ar'
                                    ? '⭐ قبل ساعة (60 د)'
                                    : '⭐ 1 h avant'
                                  : mins === 15
                                    ? lang === 'ar'
                                      ? 'قبل 15 دقيقة'
                                      : '15 min avant'
                                    : mins === 120
                                      ? lang === 'ar'
                                        ? 'قبل ساعتين'
                                        : '2 h avant'
                                      : lang === 'ar'
                                        ? 'قبل يوم واحد'
                                        : '1 jour avant'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving || !draftText.trim()}
                  className="w-full h-10 inline-flex items-center justify-center gap-2 text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.remindersAddButton}</span>
                </button>

                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
              </form>

              {/* Reminders List */}
              {sortedReminders.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">{t.remindersEmpty}</p>
              ) : (
                <ul className="space-y-2.5">
                  {sortedReminders.map((item) => {
                    const scheduledMs = item.dateTime ? new Date(item.dateTime).getTime() : NaN;
                    const advanceMin = item.notifyBeforeMinutes ?? 0;
                    const triggerMs = Number.isNaN(scheduledMs) ? NaN : scheduledMs - advanceMin * 60 * 1000;
                    const isDue =
                      !item.completed &&
                      !Number.isNaN(triggerMs) &&
                      triggerMs <= Date.now();

                    return (
                      <li
                        key={item.id}
                        className={`p-3 rounded-xl border flex items-start gap-3 transition-colors ${
                          item.completed
                            ? 'bg-slate-50 border-slate-200 opacity-65'
                            : isDue
                              ? 'bg-amber-50 border-amber-300 shadow-sm'
                              : 'bg-white border-slate-200 shadow-xs'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void onToggleDone(item)}
                          aria-label={t.remindersMarkDoneLabel}
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            item.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-300 hover:border-emerald-500'
                          }`}
                        >
                          {item.completed && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <div className="flex-1 min-w-0 space-y-1">
                          <p
                            className={`text-xs sm:text-sm leading-snug break-words ${
                              item.completed
                                ? 'line-through text-slate-500'
                                : 'font-semibold text-slate-900'
                            }`}
                          >
                            {item.text}
                          </p>
                          {item.dateTime && (
                            <div className="space-y-1.5 pt-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span
                                  className={`font-mono tabular-nums ${
                                    isDue ? 'text-amber-900 font-bold' : 'text-slate-500'
                                  }`}
                                >
                                  {formatDateTimeDisplay(item.dateTime, lang)}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold text-[10.5px]">
                                  <Bell className="w-3 h-3" />
                                  <span>{formatAdvanceTimeOption(advanceMin, lang)}</span>
                                </span>
                              </div>

                              {/* Native Phone Calendar & Alarm buttons (rings even if app is completely closed) */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleExportCalendar(item)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10.5px] font-bold transition-colors cursor-pointer"
                                  title={t.remindersAddToCalendarBtn}
                                >
                                  <CalendarPlus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{t.remindersAddToCalendarBtn}</span>
                                </button>
                                {getGoogleCalendarLink(item) && (
                                  <a
                                    href={getGoogleCalendarLink(item)!}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-[10.5px] font-semibold transition-colors cursor-pointer"
                                    title={t.remindersGoogleCalendarBtn}
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Google</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakReminderText(item.text, lang)}
                            title={t.remindersSpeakLabel}
                            aria-label={t.remindersSpeakLabel}
                            className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDelete(item.id)}
                            title={t.remindersDeleteLabel}
                            aria-label={t.remindersDeleteLabel}
                            className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
