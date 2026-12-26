import { useEffect } from 'react';
import { Bell, BellOff, Calendar, Clock, Volume2, X } from 'lucide-react';
import type { Language, UserReminder } from '../types';
import type { Translations } from '../data/i18n';
import { formatAdvanceTimeOption, stopAppointmentAlarm } from '../utils/appointmentAlarm';

interface AppointmentAlarmModalProps {
  t: Translations;
  lang: Language;
  reminder: UserReminder;
  onDismiss: () => void;
  onSnooze: (reminder: UserReminder, minutes: number) => void;
  onOpenRemindersList: () => void;
}

export function AppointmentAlarmModal({
  t,
  lang,
  reminder,
  onDismiss,
  onSnooze,
  onOpenRemindersList,
}: AppointmentAlarmModalProps) {
  const isRtl = lang === 'ar';
  const advanceMinutes = reminder.notifyBeforeMinutes ?? 0;

  useEffect(() => {
    // When modal mounts, ringing is already initiated.
    // If user presses Escape key, dismiss and stop ringing.
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAppointmentAlarm();
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  const handleStopRinging = () => {
    stopAppointmentAlarm();
    onDismiss();
  };

  const handleSnooze = () => {
    stopAppointmentAlarm();
    onSnooze(reminder, 5);
  };

  const advanceText =
    advanceMinutes > 0
      ? formatAdvanceTimeOption(advanceMinutes, lang)
      : t.remindersAdvanceExact;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.35)] p-5 text-center space-y-4 my-auto relative animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleStopRinging}
          className="absolute top-3 end-3 w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          aria-label={t.closeForm}
        >
          <X className="w-4 h-4" />
        </button>

        {/* Pulsing Alarm Bell Icon */}
        <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-400/25 animate-ping" />
          <div className="relative w-16 h-16 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Bell className="w-8 h-8 motion-safe:animate-bounce" />
          </div>
        </div>

        {/* Alarm Title & Timing */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 text-amber-900 dark:text-amber-200 text-xs font-bold">
            <Volume2 className="w-3.5 h-3.5 animate-pulse" />
            <span>{advanceText}</span>
          </div>
          <h2 id="alarm-title" className="text-lg font-black text-slate-900 dark:text-white pt-1">
            {t.remindersAlarmActiveTitle}
          </h2>
        </div>

        {/* Reminder text body */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-start space-y-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug break-words">
            {reminder.text}
          </p>
          {reminder.dateTime && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{reminder.dateTime.replace('T', ' ')}</span>
            </div>
          )}
        </div>

        {/* Primary Action: Stop Ringing */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleStopRinging}
            className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all cursor-pointer"
          >
            <BellOff className="w-5 h-5 shrink-0" />
            <span>{t.remindersStopAlarmBtn}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSnooze}
              className="h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.remindersSnooze5mBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                handleStopRinging();
                onOpenRemindersList();
              }}
              className="h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.remindersButton}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
