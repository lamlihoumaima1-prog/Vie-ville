import type { UserReminder } from '../types';

function formatDateToIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getUTCFullYear();
  const month = pad(date.getUTCMonth() + 1);
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());
  const seconds = pad(date.getUTCSeconds());
  return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

function getTriggerString(minutes: number): string {
  if (minutes <= 0) return '-PT0M';
  if (minutes === 1440) return '-P1D';
  return `-PT${minutes}M`;
}

/**
 * Generates and triggers download of an .ics file with native phone alarm (VALARM)
 * Works directly on iOS Calendar (iPhone), Google Calendar, and Android native calendar.
 */
export function exportReminderToIcs(item: UserReminder): boolean {
  if (!item.dateTime) return false;
  const start = new Date(item.dateTime);
  if (Number.isNaN(start.getTime())) return false;

  // Default duration 30 minutes
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const now = new Date();

  const startUtc = formatDateToIcsUtc(start);
  const endUtc = formatDateToIcsUtc(end);
  const stampUtc = formatDateToIcsUtc(now);
  const uid = `vieville_rem_${item.id}_${start.getTime()}@vieville.local`;

  const advanceMinutes = item.notifyBeforeMinutes ?? 30;
  const triggerVal = getTriggerString(advanceMinutes);

  const cleanTitle = item.text.replace(/[\r\n]+/g, ' ').replace(/[;,]/g, ' ');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vie&Ville//Rappels RDV//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${cleanTitle}`,
    `DESCRIPTION:${cleanTitle}`,
    'STATUS:CONFIRMED',
    // Built-in device alarm trigger so the phone rings even if app is completely closed
    'BEGIN:VALARM',
    `TRIGGER:${triggerVal}`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${cleanTitle}`,
    'END:VALARM',
    'BEGIN:VALARM',
    `TRIGGER:${triggerVal}`,
    'ACTION:AUDIO',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  try {
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rdv-${item.id.slice(0, 8)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (err) {
    console.error('Failed to export .ics calendar event', err);
    return false;
  }
}

/**
 * Builds direct Google Calendar Web Template link for quick mobile addition
 */
export function getGoogleCalendarLink(item: UserReminder): string | null {
  if (!item.dateTime) return null;
  const start = new Date(item.dateTime);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const startUtc = formatDateToIcsUtc(start);
  const endUtc = formatDateToIcsUtc(end);

  const title = encodeURIComponent(item.text);
  const details = encodeURIComponent(
    `تذكير من تطبيق Vie&Ville\nالموعد: ${item.text}`
  );

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startUtc}/${endUtc}&details=${details}`;
}
