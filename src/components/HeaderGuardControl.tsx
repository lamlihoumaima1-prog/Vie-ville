import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldOff,
  Timer,
  Unlock,
} from 'lucide-react';
import type { Language } from '../types';
import {
  GUARD_DISABLE_EVENT,
  GUARD_LOCK_NOW_EVENT,
  GUARD_OPEN_SETTINGS_EVENT,
  GUARD_PIN_UPDATED_EVENT,
  GUARD_STATE_SYNC_EVENT,
  GUARD_TOGGLE_PERSISTENCE_EVENT,
  STORAGE_CONFIG_KEY,
  STORAGE_LOCK_DEADLINE_KEY,
  TIMED_LOCK_SECONDS,
  isAnyProtectionEnabled,
  loadGuardConfig,
  type GuardStateSnapshot,
} from '../utils/smartGuardPin';

interface HeaderGuardControlProps {
  lang: Language;
}

function formatMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function readInitialSnapshot(): GuardStateSnapshot {
  const cfg = loadGuardConfig();
  let remaining: number | null = null;
  if (cfg.enabled && cfg.unlockPersistence === 'lock_2min') {
    try {
      const raw = sessionStorage.getItem(STORAGE_LOCK_DEADLINE_KEY);
      const deadline = raw ? Number(raw) : 0;
      if (deadline > Date.now()) {
        remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      } else {
        remaining = TIMED_LOCK_SECONDS;
      }
    } catch {
      remaining = TIMED_LOCK_SECONDS;
    }
  }
  return {
    enabled: cfg.enabled,
    unlocked: true,
    mode: cfg.mode,
    protectionMode: cfg.protectionMode ?? (cfg.mode === 'seniors' ? 'guard_biometric' : 'guard_code'),
    unlockPersistence: cfg.unlockPersistence ?? 'keep_open',
    autoLockRemaining: remaining,
    anyProtectionEnabled: isAnyProtectionEnabled(cfg),
  };
}

export function HeaderGuardControl({ lang }: HeaderGuardControlProps) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<GuardStateSnapshot>(readInitialSnapshot);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const isAr = lang === 'ar';
  const isEn = lang === 'en';

  useEffect(() => {
    const syncFromConfig = () => {
      setState(readInitialSnapshot());
    };
    const handleStateSync = (evt: Event) => {
      const custom = evt as CustomEvent<GuardStateSnapshot>;
      if (custom.detail) {
        setState(custom.detail);
      } else {
        syncFromConfig();
      }
    };
    window.addEventListener(GUARD_PIN_UPDATED_EVENT, syncFromConfig);
    window.addEventListener(GUARD_STATE_SYNC_EVENT, handleStateSync);
    window.addEventListener('storage', syncFromConfig);
    return () => {
      window.removeEventListener(GUARD_PIN_UPDATED_EVENT, syncFromConfig);
      window.removeEventListener(GUARD_STATE_SYNC_EVENT, handleStateSync);
      window.removeEventListener('storage', syncFromConfig);
    };
  }, []);

  // Local countdown fallback ticker when in timed mode
  useEffect(() => {
    if (!state.enabled || state.unlockPersistence !== 'lock_2min') return;
    const id = window.setInterval(() => {
      try {
        const raw = sessionStorage.getItem(STORAGE_LOCK_DEADLINE_KEY);
        const deadline = raw ? Number(raw) : 0;
        if (deadline > 0) {
          const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
          setState((prev) =>
            prev.autoLockRemaining === left ? prev : { ...prev, autoLockRemaining: left }
          );
        }
      } catch {
        // ignore
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.enabled, state.unlockPersistence]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const dispatchAction = (eventName: string) => {
    try {
      window.dispatchEvent(new CustomEvent(eventName));
    } catch {
      // ignore
    }
    setOpen(false);
  };

  // Two-line compact labels for the active mode
  const [line1, line2]: [string, string] = !state.enabled
    ? isAr
      ? ['الحارس', 'معطّل']
      : isEn
        ? ['Guard', 'Off']
        : ['Garde', 'Off']
    : state.protectionMode === 'guard_biometric'
      ? isAr
        ? ['مود', 'سينيور']
        : isEn
          ? ['Senior', 'Bio']
          : ['Senior', 'Bio']
      : state.protectionMode === 'app_code_only'
        ? isAr
          ? ['كود', 'التطبيق']
          : isEn
            ? ['App', 'PIN']
            : ['Code', 'App']
        : isAr
          ? ['مود', 'جينيور']
          : isEn
            ? ['Junior', 'Mode']
            : ['Mode', 'Junior'];
  const activeModeLabel = `${line1} ${line2}`;

  const isTimed = state.enabled && state.unlockPersistence === 'lock_2min';

  const ModeIcon = !state.enabled
    ? ShieldOff
    : state.protectionMode === 'guard_biometric'
      ? Fingerprint
      : state.protectionMode === 'app_code_only'
        ? KeyRound
        : ShieldCheck;

  const pillClass = !state.enabled
    ? 'bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300'
    : isTimed
      ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700'
      : state.protectionMode === 'guard_biometric'
        ? 'bg-teal-700 hover:bg-teal-800 text-white border-teal-800'
        : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-800';

  // Ensure STORAGE_CONFIG_KEY stays referenced for clarity/lint
  void STORAGE_CONFIG_KEY;

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={activeModeLabel}
        title={activeModeLabel}
        className={`h-7 px-1.5 sm:px-2 rounded-lg border text-[9.5px] sm:text-[10px] font-bold inline-flex items-center gap-1 shadow-xs transition-colors whitespace-nowrap cursor-pointer ${pillClass}`}
      >
        <ModeIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="flex flex-col items-center leading-[1.02] text-center">
          <span>{line1}</span>
          <span>{line2}</span>
        </span>
        {isTimed && (
          <span className="font-mono text-[9.5px] px-0.5 rounded bg-black/20 shrink-0">
            {formatMmSs(state.autoLockRemaining ?? TIMED_LOCK_SECONDS)}
          </span>
        )}
        {open ? (
          <ChevronUp className="w-2.5 h-2.5 opacity-85 shrink-0" />
        ) : (
          <ChevronDown className="w-2.5 h-2.5 opacity-85 shrink-0" />
        )}
      </button>

      {open && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="absolute top-full mt-1.5 start-0 w-[min(360px,calc(100vw-1rem))] z-50 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 rtl:divide-x-reverse divide-slate-700">
            {/* Slot 1: Lock Screen Now */}
            <button
              type="button"
              onClick={() => dispatchAction(GUARD_LOCK_NOW_EVENT)}
              className="px-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-300 text-[10.5px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">
                {isAr ? 'إغلاق الشاشة' : isEn ? 'Lock now' : 'Verrouiller'}
              </span>
            </button>

            {/* Slot 2: Status & Toggle 10 min / Permanent */}
            <button
              type="button"
              onClick={() => dispatchAction(GUARD_TOGGLE_PERSISTENCE_EVENT)}
              className={`px-2 py-2.5 text-[10.5px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                isTimed
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-300'
              }`}
            >
              {isTimed ? (
                <>
                  <Timer className="w-4 h-4 shrink-0" />
                  <span className="font-mono text-[10px]">
                    {formatMmSs(state.autoLockRemaining ?? TIMED_LOCK_SECONDS)}
                  </span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-full">
                    {isAr ? 'دائم / 10د' : isEn ? 'Open / 10m' : 'Libre / 10m'}
                  </span>
                </>
              )}
            </button>

            {/* Slot 3: Activate / Configure Guard */}
            <button
              type="button"
              onClick={() => dispatchAction(GUARD_OPEN_SETTINGS_EVENT)}
              className="px-2 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white text-[10.5px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">
                {isAr ? 'تفعيل الحارس' : isEn ? 'Guard setup' : 'Configurer'}
              </span>
            </button>

            {/* Slot 4: Disable Guard */}
            <button
              type="button"
              onClick={() => dispatchAction(GUARD_DISABLE_EVENT)}
              className="px-2 py-2.5 bg-rose-700 hover:bg-rose-600 text-white text-[10.5px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <ShieldOff className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">
                {isAr ? 'تعطيل الحارس' : isEn ? 'Disable' : 'Désactiver'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
