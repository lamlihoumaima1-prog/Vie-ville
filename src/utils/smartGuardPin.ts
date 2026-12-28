export type GuardLang = 'ar' | 'fr' | 'en';
export type GuardMode = 'young' | 'seniors';
export type ProtectionMode = 'guard_code' | 'guard_biometric' | 'app_code_only';
export type TimeoutSeconds = 30 | 40 | 50;
export type PinSymbolOrder = 'at_hash' | 'hash_at';
export type UnlockPersistenceMode = 'keep_open' | 'lock_2min';

export interface GuardConfig {
  enabled: boolean;
  mode: GuardMode;
  protectionMode: ProtectionMode;
  timeoutSeconds: TimeoutSeconds;
  pinHash: string;
  pinVersion?: number;
  pinScopeEmail?: string;
  /** Separate 4-digit Vault App PIN (SHA-256 hash) */
  appPinHash?: string;
  /** Barcode / QR Pass lock settings */
  barcodeEnabled?: boolean;
  barcodeHash?: string;
  barcodeUpdatedAt?: number;
  barcodeTokenPreview?: string;
  /** Independent Smart Guard condition toggles (included in integrity signature) */
  requirePhoneLast3: boolean;
  requirePostalCode: boolean;
  requireInstantCode: boolean;
  requirePersonalPin: boolean;
  requireSlider: boolean;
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

export const TIMED_LOCK_MINUTES = 10;
export const TIMED_LOCK_SECONDS = TIMED_LOCK_MINUTES * 60; // 600s
export const TIMED_LOCK_DURATION_MS = TIMED_LOCK_SECONDS * 1000; // 600_000ms

export const STORAGE_CONFIG_KEY = 'amigo_sg_config_v1';
export const STORAGE_UNLOCKED_KEY = 'amigo_sg_session_unlocked';
export const STORAGE_SESSION_NONCE_KEY = 'amigo_sg_session_nonce';
export const STORAGE_LOCK_DEADLINE_KEY = 'amigo_sg_lock_deadline';
export const STORAGE_STEP2_COMPLETE_PREFIX = 'amigo_step2_done_';
export const STORAGE_LOCAL_PROFILE_PREFIX = 'amigo_local_profile_';

export const GUARD_PIN_UPDATED_EVENT = 'amigo_sg_pin_updated';
export const OPEN_PROFILE_EVENT = 'amigo_open_profile';
export const GUARD_OPEN_SETTINGS_EVENT = 'amigo_sg_open_settings';
export const GUARD_LOCK_NOW_EVENT = 'amigo_sg_lock_now';
export const GUARD_TOGGLE_PERSISTENCE_EVENT = 'amigo_sg_toggle_persistence';
export const GUARD_DISABLE_EVENT = 'amigo_sg_disable';
export const GUARD_FORCE_RELOCK_EVENT = 'amigo_sg_force_relock';
export const GUARD_STATE_SYNC_EVENT = 'amigo_sg_state_sync';

export interface GuardStateSnapshot {
  enabled: boolean;
  unlocked: boolean;
  mode: GuardMode;
  protectionMode: ProtectionMode;
  unlockPersistence: UnlockPersistenceMode;
  autoLockRemaining: number | null;
  anyProtectionEnabled: boolean;
}

export const DEFAULT_GUARD_CONFIG: GuardConfig = {
  enabled: false,
  mode: 'young',
  protectionMode: 'guard_code',
  timeoutSeconds: 30,
  pinHash: '',
  appPinHash: '',
  barcodeEnabled: false,
  barcodeHash: '',
  barcodeUpdatedAt: 0,
  barcodeTokenPreview: '',
  requirePhoneLast3: true,
  requirePostalCode: true,
  requireInstantCode: true,
  requirePersonalPin: true,
  requireSlider: true,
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
  const full = `vv_sg_shield_v3|${origin}|${payload}`;
  for (let i = 0; i < full.length; i += 1) {
    const ch = full.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Integrity signature covering core guard configuration including all 5 independent condition flags.
 */
export function computeGuardIntegritySig(cfg: GuardConfig): string {
  const core = [
    cfg.enabled ? '1' : '0',
    cfg.mode,
    cfg.protectionMode || 'guard_code',
    String(cfg.timeoutSeconds),
    cfg.pinHash || '',
    String(cfg.pinVersion ?? 0),
    cfg.pinScopeEmail || '',
    cfg.appPinHash || '',
    cfg.barcodeEnabled ? '1' : '0',
    cfg.barcodeHash || '',
    cfg.requirePhoneLast3 ? '1' : '0',
    cfg.requirePostalCode ? '1' : '0',
    cfg.requireInstantCode ? '1' : '0',
    cfg.requirePersonalPin ? '1' : '0',
    cfg.requireSlider ? '1' : '0',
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

export function isAnyProtectionEnabled(cfg?: GuardConfig): boolean {
  const c = cfg ?? loadGuardConfig();
  return Boolean(
    c.enabled ||
      c.appPinHash ||
      c.barcodeEnabled ||
      c.biometricCredId ||
      c.locationLockEnabled
  );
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
      `unlock|${nonce}|${cfg.enabled ? '1' : '0'}|${cfg.mode}|${cfg.protectionMode}|${cfg.pinHash}|${cfg.appPinHash || ''}|${cfg.barcodeHash || ''}|${cfg.biometricCredId || ''}`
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
      `unlock|${nonce}|${cfg.enabled ? '1' : '0'}|${cfg.mode}|${cfg.protectionMode}|${cfg.pinHash}|${cfg.appPinHash || ''}|${cfg.barcodeHash || ''}|${cfg.biometricCredId || ''}`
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

export function emitGuardConfigUpdated(): void {
  try {
    window.dispatchEvent(new CustomEvent(GUARD_PIN_UPDATED_EVENT));
  } catch {
    // Ignore event dispatch issues
  }
}

export function saveGuardConfig(next: GuardConfig): void {
  try {
    const sealed: GuardConfig = {
      ...DEFAULT_GUARD_CONFIG,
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
      const parsed = JSON.parse(raw) as Partial<GuardConfig>;
      const merged: GuardConfig = {
        ...DEFAULT_GUARD_CONFIG,
        ...parsed,
        requirePhoneLast3: parsed.requirePhoneLast3 ?? true,
        requirePostalCode: parsed.requirePostalCode ?? true,
        requireInstantCode: parsed.requireInstantCode ?? true,
        requirePersonalPin: parsed.requirePersonalPin ?? true,
        requireSlider: parsed.requireSlider ?? true,
        protectionMode:
          parsed.protectionMode ??
          (parsed.mode === 'seniors' ? 'guard_biometric' : 'guard_code'),
      };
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
  return { ...DEFAULT_GUARD_CONFIG };
}

export function hasRegisteredPersonalPin(config?: GuardConfig): boolean {
  const cfg = config ?? loadGuardConfig();
  return Boolean(cfg.pinHash && cfg.pinVersion === 2);
}

export function hasAppPin(config?: GuardConfig): boolean {
  const cfg = config ?? loadGuardConfig();
  return Boolean(cfg.appPinHash && cfg.appPinHash.length >= 16);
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
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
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

/** Separate 4-digit Vault / App Lock PIN helpers (stored as SHA-256 hash) */
export async function saveAppPin(digits4: string, email?: string): Promise<GuardConfig> {
  const cleanDigits = digits4.replace(/\D/g, '').slice(0, 4);
  const scope = (email || loadGuardConfig().pinScopeEmail || 'local').trim().toLowerCase();
  const hash = await sha256Hex(`vv_vault_pin|${scope}|${cleanDigits}`);
  const current = loadGuardConfig();
  const next: GuardConfig = {
    ...current,
    appPinHash: hash,
    pinScopeEmail: scope || current.pinScopeEmail,
  };
  saveGuardConfig(next);
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
  return next;
}

export async function verifyAppPin(digits4: string, email?: string): Promise<boolean> {
  const cfg = loadGuardConfig();
  if (!cfg.appPinHash) return false;
  const cleanDigits = digits4.replace(/\D/g, '').slice(0, 4);
  if (cleanDigits.length !== 4) return false;
  const scope = (cfg.pinScopeEmail || email || 'local').trim().toLowerCase();
  const candidate = await sha256Hex(`vv_vault_pin|${scope}|${cleanDigits}`);
  return timingSafeEqualHex(candidate, cfg.appPinHash);
}

export function clearAppPin(): GuardConfig {
  const current = loadGuardConfig();
  const next: GuardConfig = {
    ...current,
    appPinHash: '',
  };
  saveGuardConfig(next);
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
  return next;
}

/** Barcode / QR Pass helpers */
export function generateBarcodeToken(): string {
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');
  return `VV-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export async function saveBarcodePass(
  rawToken: string,
  enabled: boolean
): Promise<GuardConfig> {
  const clean = rawToken.trim().toUpperCase().replace(/\s+/g, '');
  const hash = clean ? await sha256Hex(`vv_barcode_v1|${clean}`) : '';
  const current = loadGuardConfig();
  const next: GuardConfig = {
    ...current,
    barcodeEnabled: enabled && Boolean(hash),
    barcodeHash: hash,
    barcodeUpdatedAt: Date.now(),
    barcodeTokenPreview: clean ? `${clean.slice(0, 7)}••••${clean.slice(-4)}` : '',
  };
  saveGuardConfig(next);
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
  return next;
}

export function setBarcodeEnabled(enabled: boolean): GuardConfig {
  const current = loadGuardConfig();
  const next: GuardConfig = {
    ...current,
    barcodeEnabled: enabled && Boolean(current.barcodeHash),
  };
  saveGuardConfig(next);
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
  return next;
}

export async function verifyBarcodePass(inputToken: string): Promise<boolean> {
  const cfg = loadGuardConfig();
  if (!cfg.barcodeHash) return false;
  const clean = inputToken.trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return false;
  const candidate = await sha256Hex(`vv_barcode_v1|${clean}`);
  return timingSafeEqualHex(candidate, cfg.barcodeHash);
}

/** Apply one of the 3 protection modes smoothly without kicking the user out of the Account modal */
export async function applyProtectionMode(params: {
  mode: ProtectionMode;
  email?: string;
  phone?: string;
  postalAddress?: string;
  userName?: string;
  appName?: string;
}): Promise<{ ok: boolean; config: GuardConfig; bioStatus?: 'registered' | 'unsupported' | 'skipped' | 'blocked'; error?: 'app_pin_required' }> {
  const current = loadGuardConfig();
  const extractedPostal = extractPostalDigits(undefined, params.postalAddress);
  const base: GuardConfig = {
    ...current,
    phone: params.phone?.trim() || current.phone,
    postalCode: extractedPostal || current.postalCode,
    pinScopeEmail: (params.email || current.pinScopeEmail || '').trim().toLowerCase(),
    failedAttempts: 0,
    lockoutUntil: 0,
  };

  if (params.mode === 'guard_code') {
    const next: GuardConfig = {
      ...base,
      enabled: true,
      mode: 'young',
      protectionMode: 'guard_code',
      unlockPersistence: 'lock_2min',
      requirePersonalPin: true,
      requirePostalCode: true,
      requirePhoneLast3: true,
      requireInstantCode: true,
      requireSlider: true,
    };
    saveGuardConfig(next);
    writeSessionUnlockProof(next);
    try {
      sessionStorage.setItem(
        STORAGE_LOCK_DEADLINE_KEY,
        String(Date.now() + TIMED_LOCK_DURATION_MS)
      );
    } catch {
      // ignore
    }
    emitGuardConfigUpdated();
    return { ok: true, config: next };
  }

  if (params.mode === 'guard_biometric') {
    let bioCredId = base.biometricCredId;
    let bioStatus: 'registered' | 'unsupported' | 'skipped' | 'blocked' = bioCredId
      ? 'registered'
      : 'skipped';
    if (!bioCredId && isBiometricSupported()) {
      const reg = await registerBiometric(params.userName || 'User', params.appName || 'Vie&Ville');
      if (reg.ok) {
        bioCredId = reg.credId;
        bioStatus = 'registered';
      } else if (reg.reason === 'unsupported') {
        bioStatus = 'unsupported';
      } else {
        bioStatus = 'blocked';
      }
    } else if (!bioCredId) {
      bioStatus = 'unsupported';
    }
    const next: GuardConfig = {
      ...base,
      enabled: true,
      mode: 'seniors',
      protectionMode: 'guard_biometric',
      unlockPersistence: 'keep_open',
      biometricCredId: bioCredId,
      requirePhoneLast3: false,
      requirePostalCode: false,
      requireInstantCode: false,
      requirePersonalPin: false,
      requireSlider: true,
    };
    saveGuardConfig(next);
    writeSessionUnlockProof(next);
    try {
      sessionStorage.removeItem(STORAGE_LOCK_DEADLINE_KEY);
    } catch {
      // ignore
    }
    emitGuardConfigUpdated();
    return { ok: true, config: next, bioStatus };
  }

  // app_code_only: requires the 4-digit personal PIN (either Vault appPinHash or Personal Guard pinHash)
  if (!hasAppPin(base) && !hasRegisteredPersonalPin(base)) {
    return { ok: false, config: current, error: 'app_pin_required' };
  }

  const next: GuardConfig = {
    ...base,
    enabled: true,
    mode: 'young',
    protectionMode: 'app_code_only',
    requirePersonalPin: true,
    requirePostalCode: false,
    requirePhoneLast3: false,
    requireInstantCode: false,
    requireSlider: false,
  };
  saveGuardConfig(next);
  writeSessionUnlockProof(next);
  emitGuardConfigUpdated();
  return { ok: true, config: next };
}

/** Shared WebAuthn & Geolocation Helpers */
export type BiometricResult =
  | { ok: true }
  | { ok: false; reason: 'unsupported' | 'not_registered' | 'blocked' | 'cancelled' | 'error' };

export type LocationResult =
  | { ok: true }
  | { ok: false; reason: 'unsupported' | 'denied' | 'timeout' | 'outside' | 'error' };

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64u: string): Uint8Array<ArrayBuffer> {
  const padded = b64u
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(b64u.length / 4) * 4, '=');
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function isBiometricSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.credentials) &&
    typeof navigator.credentials.create === 'function' &&
    typeof navigator.credentials.get === 'function'
  );
}

function classifyBiometricError(err: unknown): 'blocked' | 'cancelled' | 'error' {
  if (err && typeof err === 'object') {
    const e = err as { name?: string; message?: string };
    const msg = (e.message || '').toLowerCase();
    if (
      e.name === 'SecurityError' ||
      msg.includes('permissions policy') ||
      msg.includes('feature is not enabled') ||
      msg.includes('not allowed in this document')
    ) {
      return 'blocked';
    }
    if (e.name === 'NotAllowedError' || e.name === 'AbortError') {
      return 'cancelled';
    }
  }
  return 'error';
}

export async function registerBiometric(
  displayName: string,
  rpName = 'Vie&Ville'
): Promise<{ ok: true; credId: string } | Exclude<BiometricResult, { ok: true }>> {
  if (!isBiometricSupported()) {
    return { ok: false, reason: 'unsupported' };
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) return { ok: false, reason: 'unsupported' };
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));
    const safeName = displayName.trim() || 'User';
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: challenge as BufferSource,
        rp: { name: rpName },
        user: {
          id: userId as BufferSource,
          name: safeName,
          displayName: safeName,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;
    if (!credential) return { ok: false, reason: 'cancelled' };
    return { ok: true, credId: bytesToBase64Url(new Uint8Array(credential.rawId)) };
  } catch (err) {
    return { ok: false, reason: classifyBiometricError(err) };
  }
}

export async function verifyBiometric(storedCredId?: string): Promise<BiometricResult> {
  if (!isBiometricSupported()) return { ok: false, reason: 'unsupported' };
  if (!storedCredId) return { ok: false, reason: 'not_registered' };
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const credBytes = base64UrlToBytes(storedCredId);
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: challenge as BufferSource,
        allowCredentials: [{ type: 'public-key', id: credBytes as BufferSource }],
        userVerification: 'required',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    if (!assertion) return { ok: false, reason: 'cancelled' };
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: classifyBiometricError(err) };
  }
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function requestCurrentPosition(
  timeoutMs = 10000
): Promise<
  | { ok: true; lat: number; lng: number }
  | { ok: false; reason: 'unsupported' | 'denied' | 'timeout' | 'error' }
> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({ ok: false, reason: 'unsupported' });
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) resolve({ ok: false, reason: 'denied' });
        else if (err.code === err.TIMEOUT) resolve({ ok: false, reason: 'timeout' });
        else resolve({ ok: false, reason: 'error' });
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30000 }
    );
  });
}

export async function verifyWithinSafeZone(
  homeLat: number,
  homeLng: number,
  radiusMeters: number
): Promise<LocationResult> {
  const pos = await requestCurrentPosition();
  if (!pos.ok) return pos;
  const dist = haversineDistanceMeters(pos.lat, pos.lng, homeLat, homeLng);
  return dist <= radiusMeters ? { ok: true } : { ok: false, reason: 'outside' };
}

/** Local onboarding helpers (Step 2 completion) */
export interface LocalAccountProfile {
  fullName: string;
  phone: string;
  email: string;
  completedAt: number;
}

export function loadStep2Done(uid: string): boolean {
  try {
    return localStorage.getItem(`${STORAGE_STEP2_COMPLETE_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

export function saveStep2Done(uid: string, profile?: LocalAccountProfile): void {
  try {
    localStorage.setItem(`${STORAGE_STEP2_COMPLETE_PREFIX}${uid}`, '1');
    if (profile) {
      localStorage.setItem(`${STORAGE_LOCAL_PROFILE_PREFIX}${uid}`, JSON.stringify(profile));
    }
  } catch {
    // ignore
  }
}

export function loadLocalAccountProfile(uid: string): LocalAccountProfile | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_LOCAL_PROFILE_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as LocalAccountProfile;
  } catch {
    return null;
  }
}
