import type { Language, UserReminder } from '../types';

let audioCtx: AudioContext | null = null;
let alarmIntervalId: number | null = null;
let isAlarmRinging = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Plays one melodic phone chime sequence (resembling a real phone ringtone/alarm)
 */
function playChimeSequence(ctx: AudioContext) {
  const now = ctx.currentTime;
  // Sequence of pleasant chime frequencies (D5, F#5, A5, D6)
  const notes = [
    { freq: 587.33, start: 0.0, dur: 0.22, vol: 0.35 },
    { freq: 739.99, start: 0.15, dur: 0.25, vol: 0.4 },
    { freq: 880.0, start: 0.3, dur: 0.3, vol: 0.45 },
    { freq: 1174.66, start: 0.48, dur: 0.45, vol: 0.5 },
    // Echo harmonic
    { freq: 880.0, start: 0.72, dur: 0.25, vol: 0.3 },
    { freq: 1174.66, start: 0.9, dur: 0.45, vol: 0.4 },
  ];

  for (const n of notes) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      // Smooth attack and decay
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.vol, now + n.start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    } catch {
      // Audio error ignored
    }
  }
}

/**
 * Plays an alarm ringtone that repeats until stopped
 */
export function playAppointmentAlarm() {
  const ctx = getAudioContext();
  if (!ctx) return;

  stopAppointmentAlarm();
  isAlarmRinging = true;

  // Play immediately
  playChimeSequence(ctx);

  // Repeat every 1.6s
  alarmIntervalId = window.setInterval(() => {
    if (!isAlarmRinging) return;
    const current = getAudioContext();
    if (current) {
      playChimeSequence(current);
    }
  }, 1600);

  // Auto safety stop after 60 seconds if left unattended
  window.setTimeout(() => {
    stopAppointmentAlarm();
  }, 60000);
}

/**
 * Stops any ongoing ringing alarm sound
 */
export function stopAppointmentAlarm() {
  isAlarmRinging = false;
  if (alarmIntervalId !== null) {
    window.clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }
}

/**
 * Checks if alarm is currently ringing
 */
export function isAppointmentAlarmRinging(): boolean {
  return isAlarmRinging;
}

/**
 * Tests the alarm sound with a short 3-second preview
 */
export function testAppointmentAlarmSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  stopAppointmentAlarm();
  playChimeSequence(ctx);
  vibratePhone();
}

/**
 * Vibrates the phone if supported (rhythmic alert pattern)
 */
export function vibratePhone() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([400, 200, 400, 200, 600]);
    } catch {
      // Ignore vibration error
    }
  }
}

/**
 * Requests Notification permission from the browser/OS
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

/**
 * Gets the current notification permission state
 */
export function getNotificationPermissionStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/**
 * Sends a real system notification banner to the user's phone / screen
 */
export function sendAppointmentNotification(title: string, body: string, tag = 'appointment_reminder') {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    // If ServiceWorker registration is available, prefer registration.showNotification
    if (
      'serviceWorker' in navigator &&
      navigator.serviceWorker.controller
    ) {
      void navigator.serviceWorker.ready.then((reg) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        void (reg as any).showNotification(title, {
          body,
          icon: '/favicon.ico',
          tag,
          requireInteraction: true,
          vibrate: [400, 200, 400, 200, 600],
        });
      });
      return;
    }

    // Direct Notification fallback
    new Notification(title, {
      body,
      icon: '/favicon.ico',
      tag,
      requireInteraction: true,
    });
  } catch {
    // Ignore notification invocation errors
  }
}

export const ADVANCE_NOTICE_MINUTES = [
  0, // At exact time
  15, // 15 minutes before
  30, // 30 minutes before (half an hour - requested)
  60, // 1 hour before (requested)
  120, // 2 hours before
  1440, // 1 day before
] as const;

export type AdvanceNoticeMinutes = (typeof ADVANCE_NOTICE_MINUTES)[number];

export function formatAdvanceTimeOption(minutes: number, lang: Language): string {
  if (minutes === 0) {
    if (lang === 'ar') return 'في نفس وقت الموعد (0 دقيقة)';
    if (lang === 'en') return 'At exact appointment time';
    return "À l'heure exacte du rendez-vous";
  }
  if (minutes === 15) {
    if (lang === 'ar') return 'قبل الموعد بـ 15 دقيقة';
    if (lang === 'en') return '15 minutes before';
    return '15 minutes avant';
  }
  if (minutes === 30) {
    if (lang === 'ar') return 'قبل الموعد بنصف ساعة (30 دقيقة)';
    if (lang === 'en') return '30 minutes before (half hour)';
    return '30 minutes avant (une demi-heure)';
  }
  if (minutes === 60) {
    if (lang === 'ar') return 'قبل الموعد بساعة واحدة (60 دقيقة)';
    if (lang === 'en') return '1 hour before';
    return '1 heure avant';
  }
  if (minutes === 120) {
    if (lang === 'ar') return 'قبل الموعد بساعتين';
    if (lang === 'en') return '2 hours before';
    return '2 heures avant';
  }
  if (minutes === 1440) {
    if (lang === 'ar') return 'قبل الموعد بيوم واحد (24 ساعة)';
    if (lang === 'en') return '1 day before (24 hours)';
    return '1 jour avant (24 heures)';
  }
  if (lang === 'ar') return `قبل الموعد بـ ${minutes} دقيقة`;
  if (lang === 'en') return `${minutes} min before`;
  return `${minutes} min avant`;
}

export function formatAlertNotificationBody(item: UserReminder, lang: Language): string {
  const advance = item.notifyBeforeMinutes ?? 0;
  if (advance === 30) {
    if (lang === 'ar') return `موعدك بعد نصف ساعة: ${item.text}`;
    if (lang === 'en') return `Your appointment is in 30 minutes: ${item.text}`;
    return `Votre rendez-vous est dans 30 minutes : ${item.text}`;
  }
  if (advance === 60) {
    if (lang === 'ar') return `موعدك بعد ساعة واحدة: ${item.text}`;
    if (lang === 'en') return `Your appointment is in 1 hour: ${item.text}`;
    return `Votre rendez-vous est dans 1 heure : ${item.text}`;
  }
  if (advance > 0) {
    if (lang === 'ar') return `موعدك بعد ${advance} دقيقة: ${item.text}`;
    if (lang === 'en') return `Your appointment is in ${advance} minutes: ${item.text}`;
    return `Votre rendez-vous est dans ${advance} minutes : ${item.text}`;
  }
  if (lang === 'ar') return `حان موعدك الآن: ${item.text}`;
  if (lang === 'en') return `Your appointment is now: ${item.text}`;
  return `C'est l'heure de votre rendez-vous : ${item.text}`;
}
