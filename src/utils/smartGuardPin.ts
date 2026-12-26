export type GuardLang = 'ar' | 'fr' | 'en';
export type GuardMode = 'young' | 'seniors';
export type TimeoutSeconds = 30 | 40 | 50;
export type PinSymbolOrder = 'at_hash' | 'hash_at';
export type UnlockPersistenceMode = 'keep_open' | 'lock_2min';

export interface GuardConfig {
  enabled: boolean;
  mode: GuardMode;
  timeoutSeconds: TimeoutSeconds;
  pinHash: string;
  pinVersion?: number;
  pinScopeEmail?: string;
  postalCode: string;
  phone: string;
  locationLockEnabled: boolean;
  homeLat?: number;
  homeLng?: number;
  locationRadiusMeters: number;
  biometricCredId?: string;
  unlockPersistence?: UnlockPersistenceMode;
  failedAttempts?: number;
  lockoutUntil?: number;
  integritySig?: string;
}

export const STORAGE_CONFIG_KEY = 'amigo_sg_config_v1';
export const STORAGE_UNLOCKED_KEY = 'amigo_sg_session_unlocked';
export const STORAGE_SESSION_NONCE_KEY = 'amigo_sg_session_nonce';
export const STORAGE_LOCK_DEADLINE_KEY = 'amigo_sg_lock_deadline';
export const GUARD_PIN_UPDATED_EVENT = 'amigo_sg_pin_updated';
export const OPEN_PROFILE_EVENT = 'amigo_open_profile';

export const DEFAULT_GUARD_CONFIG: GuardConfig = {
  enabled: false,
  mode: 'young',
  timeoutSeconds: 30,
  pinHash: '',
  postalCode: '',
  phone: '',
  locationLockEnabled: false,
  locationRadiusMeters: 2000,
  unlockPersistence: 'keep_open',
  failedAttempts: 0,
  lockoutUntil: 0,
};

export function formatPersonalCode(digits4: string, order: PinSymbolOrder): string {
  return order === 'at_hash' ? `@${digits4}#` : `#${digits4}@`;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const buffer = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function fastKeyedDigest(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'local';
  const full = `vv_sg_shield_v2|${origin}|${payload}`;
  for (let i = 0; i < full.length; i += 1) {
    const ch = full.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function computeGuardIntegritySig(cfg: GuardConfig): string {
  const core = [
    cfg.enabled ? '1' : '0',
    cfg.mode,
    String(cfg.timeoutSeconds),
    cfg.pinHash || '',
    String(cfg.pinVersion ?? 0),
    cfg.pinScopeEmail || '',
    cfg.postalCode || '',
    cfg.phone || '',
    cfg.locationLockEnabled ? '1' : '0',
    cfg.homeLat != null ? cfg.homeLat.toFixed(5) : '',
    cfg.homeLng != null ? cfg.homeLng.toFixed(5) : '',
    String(cfg.locationRadiusMeters ?? 2000),
    cfg.biometricCredId || '',
    cfg.unlockPersistence ?? 'keep_open',
    String(cfg.failedAttempts ?? 0),
    String(cfg.lockoutUntil ?? 0),
  ].join('|');
  return fastKeyedDigest(core);
}

export function isGuardConfigTampered(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<GuardConfig>;
    if (typeof parsed.integritySig !== 'string') return false;
    const merged: GuardConfig = { ...DEFAULT_GUARD_CONFIG, ...parsed };
    const expected = computeGuardIntegritySig(merged);
    return !timingSafeEqualHex(parsed.integritySig, expected);
  } catch {
    return true;
  }
}

export function writeSessionUnlockProof(cfg: GuardConfig): string {
  try {
    let nonce = sessionStorage.getItem(STORAGE_SESSION_NONCE_KEY) || '';
    if (!nonce || nonce.length < 16) {
      const rnd = new Uint8Array(12);
      window.crypto.getRandomValues(rnd);
      nonce = Array.from(rnd)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      sessionStorage.setItem(STORAGE_SESSION_NONCE_KEY, nonce);
    }
    const proof = fastKeyedDigest(
      `unlock|${nonce}|${cfg.enabled ? '1' : '0'}|${cfg.mode}|${cfg.pinHash}|${cfg.biometricCredId || ''}`
    );
    sessionStorage.setItem(STORAGE_UNLOCKED_KEY, proof);
    return proof;
  } catch {
    return '';
  }
}

export function hasValidSessionUnlockProof(cfg: GuardConfig): boolean {
  try {
    const stored = sessionStorage.getItem(STORAGE_UNLOCKED_KEY) || '';
    const nonce = sessionStorage.getItem(STORAGE_SESSION_NONCE_KEY) || '';
    if (!stored || !nonce) return false;
    const expected = fastKeyedDigest(
      `unlock|${nonce}|${cfg.enabled ? '1' : '0'}|${cfg.mode}|${cfg.pinHash}|${cfg.biometricCredId || ''}`
    );
    return timingSafeEqualHex(stored, expected);
  } catch {
    return false;
  }
}

export function clearSessionUnlockProof(): void {
  try {
    sessionStorage.removeItem(STORAGE_UNLOCKED_KEY);
    sessionStorage.removeItem(STORAGE_LOCK_DEADLINE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function extractPostalDigits(rawPostal?: string, rawAddress?: string): string {
  if (rawPostal) {
    const clean = rawPostal.replace(/\D/g, '');
    if (clean.length >= 4) return clean;
  }
  if (rawAddress) {
    const match = rawAddress.match(/\b\d{4,6}\b/);
    if (match) return match[0];
  }
  return '';
}

export function saveGuardConfig(next: GuardConfig): void {
  try {
    const sealed: GuardConfig = {
      ...next,
      failedAttempts: next.failedAttempts ?? 0,
      lockoutUntil: next.lockoutUntil ?? 0,
    };
    sealed.integritySig = computeGuardIntegritySig(sealed);
    localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(sealed));
  } catch {
    // Ignore storage errors
  }
}

export function loadGuardConfig(): GuardConfig {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
    if (raw) {
      const merged = { ...DEFAULT_GUARD_CONFIG, ...(JSON.parse(raw) as Partial<GuardConfig>) };
      if (merged.mode === 'young' && merged.pinHash && merged.pinVersion !== 2) {
        const migrated: GuardConfig = {
          ...merged,
          enabled: false,
          pinHash: '',
          pinVersion: 2,
        };
        saveGuardConfig(migrated);
        return migrated;
      }
      if (!merged.integritySig) {
        saveGuardConfig(merged);
      }
      return merged;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_GUARD_CONFIG;
}

export function hasRegisteredPersonalPin(config?: GuardConfig): boolean {
  const cfg = config ?? loadGuardConfig();
  return Boolean(cfg.pinHash && cfg.pinVersion === 2);
}

export async function savePersonalPinFromProfile(params: {
  phone: string;
  email: string;
  postalAddress?: string;
  digits4: string;
  order: PinSymbolOrder;
}): Promise<GuardConfig> {
  const phoneDigits = params.phone.replace(/\D/g, '');
  const last3 = phoneDigits.slice(-3);
  const scopeEmail = params.email.trim().toLowerCase();
  const cleanDigits = params.digits4.replace(/\D/g, '').slice(0, 4);
  const formattedPin = formatPersonalCode(cleanDigits, params.order);
  const pinHash = await sha256Hex(`${last3}|${scopeEmail}|${formattedPin}`);

  const current = loadGuardConfig();
  const extractedPostal = extractPostalDigits(undefined, params.postalAddress);
  const next: GuardConfig = {
    ...current,
    phone: params.phone.trim() || current.phone,
    postalCode: extractedPostal || current.postalCode,
    pinHash,
    pinVersion: 2,
    pinScopeEmail: scopeEmail,
  };
  saveGuardConfig(next);
  try {
    window.dispatchEvent(new CustomEvent(GUARD_PIN_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch issues
  }
  return next;
}

export async function verifyPersonalPin(params: {
  digits4: string;
  order: PinSymbolOrder;
  email?: string;
  phone?: string;
}): Promise<boolean> {
  const cfg = loadGuardConfig();
  if (!hasRegisteredPersonalPin(cfg)) return false;
  const cleanDigits = params.digits4.replace(/\D/g, '').slice(0, 4);
  if (cleanDigits.length !== 4) return false;

  const phoneDigits = (cfg.phone || params.phone || '').replace(/\D/g, '');
  const last3 = phoneDigits.slice(-3);
  const scopeEmail = (cfg.pinScopeEmail || params.email || '').trim().toLowerCase();
  const formattedPin = formatPersonalCode(cleanDigits, params.order);
  const candidateHash = await sha256Hex(`${last3}|${scopeEmail}|${formattedPin}`);
  return timingSafeEqualHex(candidateHash, cfg.pinHash);
}
