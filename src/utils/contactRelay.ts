import type { LocalPost } from '../types';

export type ContactChannel = 'phone' | 'sms' | 'whatsapp' | 'email' | 'relay';

export const ALL_CONTACT_CHANNELS: ContactChannel[] = [
  'phone',
  'sms',
  'whatsapp',
  'email',
  'relay',
];

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a short human-friendly relay contact code (e.g. "VV-7K2M").
 * If a seed string (such as post.id) is provided, the output is deterministic.
 */
export function generateContactCode(seed?: string): string {
  if (seed && seed.length > 0) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let out = '';
    let value = hash >>> 0;
    for (let i = 0; i < 4; i += 1) {
      out += CODE_ALPHABET[value % CODE_ALPHABET.length];
      value = Math.floor(value / CODE_ALPHABET.length) ^ ((hash >>> (i * 5)) & 0xff);
      if (value < 0) value = -value;
    }
    return `VV-${out}`;
  }
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(4);
    crypto.getRandomValues(buf);
    for (let i = 0; i < 4; i += 1) {
      out += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 4; i += 1) {
      out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
  }
  return `VV-${out}`;
}

export function getPostContactCode(post: Pick<LocalPost, 'id' | 'contactCode'>): string {
  const existing = (post.contactCode ?? '').trim().toUpperCase();
  if (/^[A-Z0-9-]{4,16}$/.test(existing)) return existing;
  return generateContactCode(post.id);
}

export function serializeContactChannels(channels: Set<ContactChannel>): string {
  return ALL_CONTACT_CHANNELS.filter((c) => channels.has(c)).join(',');
}

export function parseContactChannels(
  post: Pick<LocalPost, 'contactChannels' | 'contactPhone' | 'contactMethod' | 'contactEmail'>
): Set<ContactChannel> {
  const result = new Set<ContactChannel>();
  const raw = (post.contactChannels ?? '').trim();
  if (raw) {
    for (const part of raw.split(',')) {
      const clean = part.trim() as ContactChannel;
      if (ALL_CONTACT_CHANNELS.includes(clean)) {
        result.add(clean);
      }
    }
    return result;
  }

  // Backward compatibility for existing posts without contactChannels
  if (post.contactPhone) {
    const m = post.contactMethod ?? '';
    if (m === 'whatsapp') {
      result.add('whatsapp');
    } else if (m === 'sms') {
      result.add('sms');
    } else if (m === 'both') {
      result.add('whatsapp');
      result.add('sms');
    } else {
      result.add('phone');
    }
  }
  if (post.contactEmail) {
    result.add('email');
  }
  result.add('relay');
  return result;
}

export function formatWhatsAppDigits(phone: string, country: string): string {
  let digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    const c = country.toLowerCase();
    const prefix =
      c.includes('maroc') || c.includes('morocco')
        ? '212'
        : c === 'france'
          ? '33'
          : c.includes('belgi')
            ? '32'
            : c.includes('suisse') || c.includes('switz')
              ? '41'
              : c.includes('espagne') || c.includes('spain')
                ? '34'
                : c.includes('alg')
                  ? '213'
                  : c.includes('tun')
                    ? '216'
                    : '';
    if (prefix) digits = prefix + digits.slice(1);
  }
  return digits;
}
