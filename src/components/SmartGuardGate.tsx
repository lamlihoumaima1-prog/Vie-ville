import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck,
  Lock,
  Fingerprint,
  MapPin,
  Phone,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  Hourglass,
  X,
  ChevronRight,
  ChevronLeft,
  UserCheck,
  Unlock,
  Timer,
  Eye,
  EyeOff,
  User,
  Mail,
  Globe2,
} from "lucide-react";
import { reauthenticateWithPopup, signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import {
  GUARD_DISABLE_EVENT,
  GUARD_FORCE_RELOCK_EVENT,
  GUARD_LOCK_NOW_EVENT,
  GUARD_OPEN_SETTINGS_EVENT,
  GUARD_PIN_UPDATED_EVENT,
  GUARD_STATE_SYNC_EVENT,
  GUARD_TOGGLE_PERSISTENCE_EVENT,
  OPEN_PROFILE_EVENT,
  STORAGE_CONFIG_KEY,
  STORAGE_LOCK_DEADLINE_KEY,
  TIMED_LOCK_DURATION_MS,
  TIMED_LOCK_SECONDS,
  clearSessionUnlockProof,
  extractPostalDigits,
  formatPersonalCode,
  generateBarcodeToken,
  hasAppPin,
  hasRegisteredPersonalPin,
  hasValidSessionUnlockProof,
  isAnyProtectionEnabled,
  isGuardConfigTampered,
  loadGuardConfig,
  registerBiometric,
  requestCurrentPosition,
  saveAppPin,
  saveBarcodePass,
  saveGuardConfig,
  sha256Hex,
  timingSafeEqualHex,
  verifyAppPin,
  verifyBarcodePass,
  verifyBiometric,
  verifyWithinSafeZone,
  writeSessionUnlockProof,
  type BiometricResult,
  type GuardConfig,
  type GuardLang,
  type GuardMode,
  type GuardStateSnapshot,
  type PinSymbolOrder,
  type TimeoutSeconds,
  type UnlockPersistenceMode,
} from "../utils/smartGuardPin";

type GuardWizardStep = "guard_shield" | "choice" | "duration_setup" | "verify" | "active_done";
type VerifyTarget = "unlock_app" | "wizard_activate" | "guard_shield";

export interface SmartGuardGateProps {
  children: React.ReactNode;
  lang?: GuardLang;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  postalAddress?: string;
  postalCode?: string;
  userCountry?: string;
  userRegion?: string;
  userCity?: string;
  appName?: string;
  isSignedIn?: boolean;
}

const TIMEOUT_OPTIONS: TimeoutSeconds[] = [30, 40, 50];
const RADIUS_OPTIONS = [500, 2000, 10000] as const;

function generateThreeDigitCode(): string {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return String(100 + (arr[0] % 900));
}

function formatCountdownMmSs(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}


interface SlideTriangleUnlockProps {
  label: string;
  doneLabel: string;
  disabled?: boolean;
  busy?: boolean;
  resetSignal?: number;
  accent?: "emerald" | "amber";
  icon?: React.ReactNode;
  onComplete: () => void;
}

function SlideTriangleUnlock({
  label,
  doneLabel,
  disabled = false,
  busy = false,
  resetSignal = 0,
  accent = "emerald",
  icon,
  onComplete,
}: SlideTriangleUnlockProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number>(0);
  const startOffsetRef = useRef<number>(0);
  const maxTravelRef = useRef<number>(1);
  const [dragging, setDragging] = useState(false);
  const [offsetPx, setOffsetPx] = useState(0);
  const [maxTravelPx, setMaxTravelPx] = useState(200);
  const [snapped, setSnapped] = useState(false);
  const handleSize = 56;
  const paddingPx = 6;

  useEffect(() => {
    const measure = () => {
      const width = trackRef.current?.clientWidth ?? 300;
      const travel = Math.max(40, width - handleSize - paddingPx * 2);
      maxTravelRef.current = travel;
      setMaxTravelPx(travel);
      setOffsetPx((prev) => (snapped ? travel : Math.min(prev, travel)));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [snapped]);

  useEffect(() => {
    if (!busy && snapped) {
      const id = window.setTimeout(() => {
        setSnapped(false);
        setOffsetPx(0);
      }, 280);
      return () => window.clearTimeout(id);
    }
  }, [busy, snapped]);

  useEffect(() => {
    setSnapped(false);
    setDragging(false);
    setOffsetPx(0);
  }, [resetSignal]);

  const progress = maxTravelPx > 0 ? Math.max(0, Math.min(1, offsetPx / maxTravelPx)) : 0;
  const nearTarget = progress >= 0.78 || snapped;

  const triggerComplete = () => {
    const travel = maxTravelRef.current;
    setOffsetPx(travel);
    setSnapped(true);
    setDragging(false);
    onComplete();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || busy || snapped) return;
    const width = trackRef.current?.clientWidth ?? 300;
    const travel = Math.max(40, width - handleSize - paddingPx * 2);
    maxTravelRef.current = travel;
    setMaxTravelPx(travel);
    startXRef.current = e.clientX;
    startOffsetRef.current = offsetPx;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || disabled || busy || snapped) return;
    const delta = e.clientX - startXRef.current;
    const next = Math.max(0, Math.min(maxTravelRef.current, startOffsetRef.current + delta));
    setOffsetPx(next);
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (offsetPx >= maxTravelRef.current * 0.82) {
      triggerComplete();
    } else {
      setOffsetPx(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || busy || snapped) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      triggerComplete();
    }
  };

  const handleBg =
    accent === "amber"
      ? "bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.45)]"
      : "bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.45)]";

  return (
    <div
      ref={trackRef}
      dir="ltr"
      className={`relative w-full h-[68px] rounded-2xl bg-slate-950 border-2 select-none overflow-hidden transition-colors ${
        nearTarget
          ? "border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.28)]"
          : "border-emerald-500/40"
      } ${disabled ? "opacity-50" : ""}`}
    >
      {/* Progress fill from left to right */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-600/25 via-emerald-500/35 to-emerald-400/50 ${
          dragging ? "" : "transition-all duration-250 ease-out"
        }`}
        style={{ width: `${Math.min(100, ((offsetPx + handleSize + paddingPx) / (maxTravelPx + handleSize + paddingPx * 2)) * 100)}%` }}
      />

      {/* Centered guidance text + animated right arrows */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 px-16 text-xs font-bold tracking-tight transition-opacity ${
          progress > 0.35 ? "opacity-30" : "opacity-100"
        }`}
      >
        <span className="truncate text-slate-200">{snapped || busy ? doneLabel : label}</span>
        {!snapped && !busy && (
          <span className="inline-flex items-center -space-x-1.5 text-emerald-400 motion-safe:animate-pulse shrink-0">
            <ChevronRight className="w-4 h-4" />
            <ChevronRight className="w-4 h-4 opacity-70" />
          </span>
        )}
      </div>

      {/* Matching dashed triangle slot on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 w-[56px] h-[56px] flex items-center justify-center"
      >
        <svg viewBox="0 0 48 48" className="w-11 h-11 overflow-visible">
          <polygon
            points="9,6 42,24 9,42"
            fill={nearTarget ? "rgba(16,185,129,0.22)" : "rgba(15,23,42,0.55)"}
            stroke={nearTarget ? "#34d399" : "#64748b"}
            strokeWidth={nearTarget ? 2.5 : 2}
            strokeDasharray={nearTarget ? "0" : "5 4"}
            strokeLinejoin="round"
            className="transition-all duration-200"
          />
          {snapped && (
            <path
              d="M17 24.5l4.2 4.2 9-9"
              fill="none"
              stroke="#6ee7b7"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>

      {/* Draggable triangle handle starting on the left */}
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-disabled={disabled || busy}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`absolute top-1.5 left-1.5 w-[56px] h-[56px] flex items-center justify-center touch-none focus-visible:outline-2 focus-visible:outline-amber-300 focus-visible:outline-offset-2 ${
          dragging ? "cursor-grabbing" : "cursor-grab transition-transform duration-250 ease-out"
        } ${disabled ? "cursor-not-allowed" : ""} ${
          !dragging && !snapped && !busy && !disabled ? "motion-safe:animate-pulse" : ""
        }`}
        style={{ transform: `translate3d(${offsetPx}px, 0, 0)` }}
      >
        <div
          className={`w-[54px] h-[54px] rounded-xl flex items-center justify-center relative ${handleBg} transition-transform ${
            dragging ? "scale-105" : ""
          }`}
        >
          <svg viewBox="0 0 48 48" className="w-10 h-10 drop-shadow-sm">
            <polygon
              points="10,7 41,24 10,41"
              fill="currentColor"
              opacity={icon ? 0.22 : 1}
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
          {icon && (
            <span className="absolute inset-0 flex items-center justify-center text-slate-950">
              {icon}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function SmartGuardGate({
  children,
  lang = "ar",
  userName = "",
  userPhone = "",
  userEmail = "",
  postalAddress = "",
  postalCode = "",
  userCountry = "",
  userRegion = "",
  userCity = "",
  appName = "Vie&Ville",
  isSignedIn = true,
}: SmartGuardGateProps) {
  const isRtl = lang === "ar";
  const [config, setConfig] = useState<GuardConfig>(loadGuardConfig);
  const [tamperAlert, setTamperAlert] = useState<boolean>(() => isGuardConfigTampered());
  const [investigationBanner, setInvestigationBanner] = useState<boolean>(false);
  const [investigationDetailOpen, setInvestigationDetailOpen] = useState<boolean>(false);
  const [lockoutRemaining, setLockoutRemaining] = useState<number>(0);
  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    if (isGuardConfigTampered()) {
      clearSessionUnlockProof();
      return false;
    }
    const initial = loadGuardConfig();
    if (!isAnyProtectionEnabled(initial)) return true;
    try {
      if (!hasValidSessionUnlockProof(initial)) return false;
      if (initial.enabled && (initial.unlockPersistence ?? "keep_open") === "lock_2min") {
        const rawDeadline = sessionStorage.getItem(STORAGE_LOCK_DEADLINE_KEY);
        const deadline = rawDeadline ? Number(rawDeadline) : 0;
        if (deadline > 0 && Date.now() >= deadline) {
          clearSessionUnlockProof();
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  });
  const trustedConfigRef = useRef<GuardConfig>(config);
  const trustedUnlockedRef = useRef<boolean>(unlocked);
  const [autoLockRemaining, setAutoLockRemaining] = useState<number | null>(null);
  const [wizardStep, setWizardStep] = useState<GuardWizardStep>("choice");
  const [shieldPurpose, setShieldPurpose] = useState<"open_settings" | "switch_keep_open">(
    "open_settings"
  );
  const [pendingMode, setPendingMode] = useState<GuardMode>(config.mode);
  const [postUnlockNotice, setPostUnlockNotice] = useState<boolean>(false);

  // Setup draft fields (used when turning on Young or Seniors mode for the first time)
  const inferredPostal = useMemo(
    () => extractPostalDigits(postalCode, postalAddress) || config.postalCode,
    [postalCode, postalAddress, config.postalCode]
  );
  const effectivePhone = useMemo(
    () => userPhone.trim() || config.phone.trim(),
    [userPhone, config.phone]
  );

  const [setupPhone, setSetupPhone] = useState<string>(effectivePhone);
  const [setupPostal, setSetupPostal] = useState<string>(inferredPostal);

  // Young mode 4-box unlock state
  const [boxPhone, setBoxPhone] = useState<string>("");
  const [boxPostal, setBoxPostal] = useState<string>("");
  const [randomCode, setRandomCode] = useState<string>("");
  const [boxRandom, setBoxRandom] = useState<string>("");
  const [boxPin, setBoxPin] = useState<string>("");
  const [boxPinOrder, setBoxPinOrder] = useState<PinSymbolOrder>("at_hash");
  const [showBoxPin, setShowBoxPin] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(config.timeoutSeconds);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const timerStartedRef = useRef<boolean>(false);

  const [busy, setBusy] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [bioBlockedInEnv, setBioBlockedInEnv] = useState<boolean>(false);

  // Anti-piracy suspicion recovery (all personal information + Google Sign-In)
  const [suspFullName, setSuspFullName] = useState<string>("");
  const [suspEmail, setSuspEmail] = useState<string>("");
  const [suspPhone, setSuspPhone] = useState<string>("");
  const [suspPostalAddress, setSuspPostalAddress] = useState<string>("");
  const [suspCountry, setSuspCountry] = useState<string>("");
  const [suspCity, setSuspCity] = useState<string>("");
  const [suspGoogleVerified, setSuspGoogleVerified] = useState<boolean>(false);
  const [suspGoogleVerifiedEmail, setSuspGoogleVerifiedEmail] = useState<string>("");
  const [suspGoogleBusy, setSuspGoogleBusy] = useState<boolean>(false);

  // Extra lock-screen states: Barcode pass + first-time App Code activation
  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [barcodeVerified, setBarcodeVerified] = useState<boolean>(false);
  const [barcodeRecoverBusy, setBarcodeRecoverBusy] = useState<boolean>(false);
  const [recoveredBarcode, setRecoveredBarcode] = useState<string>("");
  const [firstTimePinDigits, setFirstTimePinDigits] = useState<string>("");
  const [firstTimePinConfirm, setFirstTimePinConfirm] = useState<string>("");

  useEffect(() => {
    const syncFromStorage = () => {
      if (isGuardConfigTampered()) return;
      const fresh = loadGuardConfig();
      trustedConfigRef.current = fresh;
      setConfig(fresh);
    };
    window.addEventListener(GUARD_PIN_UPDATED_EVENT, syncFromStorage);
    return () => window.removeEventListener(GUARD_PIN_UPDATED_EVENT, syncFromStorage);
  }, []);

  // Broadcast live guard state snapshot to HeaderGuardControl
  useEffect(() => {
    const snapshot: GuardStateSnapshot = {
      enabled: config.enabled,
      unlocked,
      mode: config.mode,
      protectionMode:
        config.protectionMode ?? (config.mode === "seniors" ? "guard_biometric" : "guard_code"),
      unlockPersistence: config.unlockPersistence ?? "keep_open",
      autoLockRemaining,
      anyProtectionEnabled: isAnyProtectionEnabled(config),
    };
    try {
      window.dispatchEvent(new CustomEvent(GUARD_STATE_SYNC_EVENT, { detail: snapshot }));
    } catch {
      // ignore
    }
  }, [config, unlocked, autoLockRemaining]);

  useEffect(() => {
    if (panelOpen && !isGuardConfigTampered()) {
      const fresh = loadGuardConfig();
      trustedConfigRef.current = fresh;
      setConfig(fresh);
    }
  }, [panelOpen]);

  // Anti-tampering / anti-piracy storage watchdog
  useEffect(() => {
    if (!isSignedIn) return;
    const checkTamper = () => {
      const trusted = trustedConfigRef.current;
      const rawCfg = (() => {
        try {
          return localStorage.getItem(STORAGE_CONFIG_KEY);
        } catch {
          return null;
        }
      })();
      const missingOrTampered =
        isGuardConfigTampered() ||
        (trusted.enabled && !rawCfg) ||
        (trusted.enabled && loadGuardConfig().enabled === false) ||
        (trusted.enabled &&
          trustedUnlockedRef.current === false &&
          hasValidSessionUnlockProof(trusted));

      if (missingOrTampered) {
        if (trusted.enabled) {
          saveGuardConfig(trusted);
          setConfig(trusted);
        }
        clearSessionUnlockProof();
        trustedUnlockedRef.current = false;
        setUnlocked(false);
        setPanelOpen(false);
        setPostUnlockNotice(false);
        setTamperAlert(true);
      }
    };
    window.addEventListener("storage", checkTamper);
    const id = window.setInterval(checkTamper, 1500);
    return () => {
      window.removeEventListener("storage", checkTamper);
      window.clearInterval(id);
    };
  }, [isSignedIn]);

  // Brute-force lockout countdown ticker
  useEffect(() => {
    const until = config.lockoutUntil ?? 0;
    if (!until || until <= Date.now()) {
      setLockoutRemaining(0);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLockoutRemaining(left);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [config.lockoutUntil]);

  useEffect(() => {
    if (effectivePhone && !setupPhone) setSetupPhone(effectivePhone);
    if (inferredPostal && !setupPostal) setSetupPostal(inferredPostal);
  }, [effectivePhone, inferredPostal, setupPhone, setupPostal]);

  const tx = useMemo(() => {
    if (lang === "fr") {
      return {
        guardTitle: "Garde du téléphone",
        optional: "Optionnel",
        on: "Activé",
        off: "Désactivé",
        youngMode: "Mode jeunes",
        seniorsMode: "Mode seniors",
        youngDesc: "4 cases + minuterie + GPS silencieux",
        seniorsDesc: "Empreinte seule + GPS + téléphone",
        lockApp: "Verrouiller",
        unlock: "Déverrouiller",
        openWithFingerprint: "Ouvrir par empreinte",
        tapHere: "Appuyez ici",
        slideTriangle: "Glissez le triangle",
        slideDone: "Validation...",
        setupNeeded: "Complétez vos données de protection",
        phoneLabel: "Numéro de téléphone",
        postalLabel: "Code postal",
        pinLabel: "Code personnel (4 chiffres + @ #)",
        pinOrderLabel: "Position des symboles (@ et #)",
        pinRegisteredInProfile: "Code personnel enregistré dans votre profil ✓",
        pinMissingInProfile: "Enregistrez d'abord votre code personnel dans votre profil.",
        openProfileForPin: "Ouvrir mon profil pour enregistrer le code",
        updateProfilePinBtn: "Modifier dans le profil",
        saveAndEnable: "Enregistrer et activer",
        pinSafeZone: "Fixer la zone GPS sûre",
        gpsActive: "Vérification GPS active",
        gpsOff: "Zone GPS désactivée",
        box1: "3 derniers chiffres du téléphone",
        box2: "Code postal",
        box3: "Code instantané",
        box4: "Code personnel (@/# + 4 chiffres)",
        expired: "Délai expiré — recommencez",
        restart: "Recommencer",
        wrongData: "Informations incorrectes.",
        wrongPhoneOrPostal: "Les 3 derniers chiffres ou le code postal ne correspondent pas.",
        wrongInstant: "Le code instantané est incorrect.",
        wrongPin: "Code personnel ou ordre (@ / #) incorrect.",
        missingPhone: "Numéro de téléphone enregistré manquant (min. 8 chiffres).",
        missingPin: "Enregistrez d'abord votre code personnel (4 chiffres + @/#) dans votre profil.",
        missingPostal: "Entrez un code postal valide (min. 4 chiffres).",
        outsideZone: "Position hors de la distance autorisée.",
        gpsDenied: "Autorisez le GPS pour continuer.",
        gpsError: "Impossible de vérifier la distance GPS.",
        gpsPinned: "Zone GPS sûre enregistrée.",
        bioBlocked: "Empreinte bloquée ici : ouvrez l'app en HTTPS sur votre téléphone.",
        bioUnsupported: "Empreinte non prise en charge sur cet appareil.",
        bioCancelled: "Vérification annulée.",
        bioError: "Échec de la vérification par empreinte.",
        disableGuard: "Désactiver le garde",
        close: "Fermer",
        seniorsActive: "Mode seniors actif : empreinte + GPS + téléphone.",
        youngActive: "Mode jeunes actif.",
        afterCodeLockLabel: "Après ouverture du verrou",
        keepOpenOption: "Garder ouvert",
        lockAfter2MinOption: "Verrouiller après 10 min",
        pinnedOpenShort: "Ouvert fixe",
        showPin: "Afficher le code",
        hidePin: "Masquer le code",
        step1Question: "Souhaitez-vous activer la protection du téléphone ?",
        activateGuardBtn: "Activer le garde",
        activateGuardSub: "Configurer le verrouillage et la vérification",
        declineGuardBtn: "Ne pas utiliser le garde",
        declineGuardSub: "Garder l'application libre sans verrouillage",
        step2Title: "Choisissez le comportement après ouverture",
        tempLockSub: "Verrouillage automatique après 10 minutes",
        keepOpenSub: "L'application reste ouverte en continu",
        proceedVerifyYoung: "Continuer (codes + triangle)",
        proceedVerifySeniors: "Continuer (empreinte + triangle)",
        backBtn: "Retour",
        guardNowActiveTitle: "Le garde est actif ✓",
        guardNowActiveTemp: "Verrouillage temporaire : l'app se verrouillera dans 10 minutes.",
        guardNowActiveKeep: "L'application reste ouverte jusqu'au verrouillage manuel.",
        returnToAppBtn: "Retour à l'application",
        slotLock: "Fermer",
        slotOpen: "Ouvert",
        slotGuard: "Garde",
        guardShieldTitle: "Garde du garde du téléphone",
        guardShieldSub: "Vérifiez d'abord pour modifier ou désactiver le garde",
        guardShieldUnlockKeepSub: "Vérifiez pour désactiver le verrouillage après 10 minutes",
        guardShieldPassed: "Protection du garde déverrouillée ✓ Vous pouvez modifier ou désactiver.",
        tamperDetectedMsg: "Alerte anti-piratage : tentative de manipulation détectée — complétez la vérification complète.",
        bruteForceLocked: (secs: number) =>
          `Trop de tentatives : verrouillage de sécurité pendant ${secs}s.`,
        investigationSuccessTap: "Vérification réussie — appuyez ici",
        investigationModalTitle: "Vérification réussie ✓",
        investigationModalBody:
          "Le garde du garde a vérifié votre code actuel et sécurisé l'application.",
        investigationContinueBtn: "Continuer",
        suspProtocolTitle: "Protocole suspicion de piratage",
        suspProtocolDesc:
          "Remplissez toutes vos informations personnelles et reconnectez-vous avec Google en plus des codes du garde :",
        suspFullNameLabel: "Nom complet",
        suspEmailLabel: "Adresse e-mail",
        suspPhoneLabel: "Numéro de téléphone complet",
        suspPostalLabel: "Adresse postale complète",
        suspCountryLabel: "Pays",
        suspRegionLabel: "Région / État",
        suspCityLabel: "Ville",
        suspGoogleBtn: "Connexion & vérification avec Google",
        suspGoogleVerifiedBadge: "Compte Google vérifié ✓",
        suspMissingAllPersonalInfo:
          "Veuillez remplir toutes vos informations personnelles avant de valider.",
        suspPersonalInfoMismatch:
          "Les informations personnelles saisies ne correspondent pas au compte enregistré.",
        suspGoogleRequired:
          "Veuillez vous connecter et vérifier votre compte avec Google.",
        suspGoogleWrongAccount:
          "Le compte Google choisi ne correspond pas à l'adresse e-mail enregistrée.",
        suspGoogleFailed:
          "Échec de la vérification Google. Veuillez réessayer.",
      };
    }
    if (lang === "en") {
      return {
        guardTitle: "Phone Guard",
        optional: "Optional",
        on: "ON",
        off: "OFF",
        youngMode: "Young mode",
        seniorsMode: "Seniors mode",
        youngDesc: "4 boxes + timer + silent GPS",
        seniorsDesc: "Fingerprint only + GPS + phone",
        lockApp: "Lock app",
        unlock: "Unlock",
        openWithFingerprint: "Unlock with fingerprint",
        tapHere: "Tap here",
        slideTriangle: "Slide the triangle",
        slideDone: "Checking...",
        setupNeeded: "Complete your protection details",
        phoneLabel: "Phone number",
        postalLabel: "Postal code",
        pinLabel: "Personal code (4 digits + @ #)",
        pinOrderLabel: "Symbol order (@ and #)",
        pinRegisteredInProfile: "Personal code registered in your profile ✓",
        pinMissingInProfile: "Please register your personal code in your profile first.",
        openProfileForPin: "Open profile to register code",
        updateProfilePinBtn: "Change in profile",
        saveAndEnable: "Save & enable",
        pinSafeZone: "Pin safe GPS zone",
        gpsActive: "GPS verification active",
        gpsOff: "GPS zone off",
        box1: "Last 3 digits of phone",
        box2: "Postal code",
        box3: "Live code",
        box4: "Personal code (@/# + 4 digits)",
        expired: "Time expired — try again",
        restart: "Restart",
        wrongData: "Incorrect verification details.",
        wrongPhoneOrPostal: "Last 3 phone digits or postal code do not match.",
        wrongInstant: "Instant code does not match.",
        wrongPin: "Personal code or symbol order (@ / #) is incorrect.",
        missingPhone: "Registered phone number missing (min. 8 digits).",
        missingPin: "Please register your personal code (4 digits + @/#) in your profile first.",
        missingPostal: "Enter a valid postal code (min. 4 digits).",
        outsideZone: "Phone is outside the allowed distance.",
        gpsDenied: "Enable GPS permission to continue.",
        gpsError: "Unable to verify GPS distance.",
        gpsPinned: "Safe GPS zone saved.",
        bioBlocked: "Fingerprint blocked in preview: open on your phone over HTTPS.",
        bioUnsupported: "Fingerprint is not supported on this device.",
        bioCancelled: "Verification cancelled.",
        bioError: "Fingerprint verification failed.",
        disableGuard: "Turn off guard",
        close: "Close",
        seniorsActive: "Seniors mode active: fingerprint + GPS + phone.",
        youngActive: "Young mode active.",
        afterCodeLockLabel: "After entering the code",
        keepOpenOption: "Keep app open",
        lockAfter2MinOption: "Lock after 10 min",
        pinnedOpenShort: "Kept open",
        showPin: "Show PIN",
        hidePin: "Hide PIN",
        step1Question: "Would you like to activate Phone Guard?",
        activateGuardBtn: "Activate Guard",
        activateGuardSub: "Configure lock duration and verification",
        declineGuardBtn: "Do not use Guard",
        declineGuardSub: "Keep the app open without lock screen",
        step2Title: "Choose what happens after unlocking",
        tempLockSub: "Auto-locks again after 10 minutes",
        keepOpenSub: "App stays open continuously",
        proceedVerifyYoung: "Continue (codes + triangle)",
        proceedVerifySeniors: "Continue (fingerprint + triangle)",
        backBtn: "Back",
        guardNowActiveTitle: "Phone Guard is active ✓",
        guardNowActiveTemp: "Temporary lock active: app will re-lock in 10 minutes.",
        guardNowActiveKeep: "App stays open until you lock it manually.",
        returnToAppBtn: "Return to app",
        slotLock: "Lock",
        slotOpen: "Open",
        slotGuard: "Guard",
        guardShieldTitle: "Phone Guard Shield",
        guardShieldSub: "Verify first to modify or turn off Phone Guard",
        guardShieldUnlockKeepSub: "Verify to turn off the 10-minute auto-lock timer",
        guardShieldPassed: "Guard shield verified ✓ You can now edit or turn off Guard.",
        tamperDetectedMsg: "Anti-tamper alert: unauthorized guard modification detected — complete full verification.",
        bruteForceLocked: (secs: number) =>
          `Too many failed attempts: security lockout for ${secs}s.`,
        investigationSuccessTap: "Investigation succeeded — tap here",
        investigationModalTitle: "Investigation succeeded ✓",
        investigationModalBody:
          "Guard Shield verified your current code and secured your app.",
        investigationContinueBtn: "Continue",
        suspProtocolTitle: "Anti-piracy suspicion protocol",
        suspProtocolDesc:
          "Fill in all your personal information and sign in with Google in addition to the Guard verification:",
        suspFullNameLabel: "Full name",
        suspEmailLabel: "Email address",
        suspPhoneLabel: "Full phone number",
        suspPostalLabel: "Full postal address",
        suspCountryLabel: "Country",
        suspRegionLabel: "Region / State",
        suspCityLabel: "City",
        suspGoogleBtn: "Sign in & verify with Google",
        suspGoogleVerifiedBadge: "Google account verified ✓",
        suspMissingAllPersonalInfo:
          "Please fill in all your personal information before continuing.",
        suspPersonalInfoMismatch:
          "Entered personal information does not match the registered account.",
        suspGoogleRequired:
          "Please sign in and verify your account with Google.",
        suspGoogleWrongAccount:
          "The selected Google account does not match the registered email.",
        suspGoogleFailed:
          "Google verification failed. Please try again.",
      };
    }
    return {
      guardTitle: "الحارس للهاتف",
      optional: "اختياري",
      on: "مفعّل",
      off: "مغلق",
      youngMode: "وضع الشباب",
      seniorsMode: "وضع الكبار",
      youngDesc: "4 خانات + مؤقت + تحقق موقع صامت",
      seniorsDesc: "البصمة فقط + حماية المسافة والهاتف",
      lockApp: "قفل التطبيق",
      unlock: "فتح التطبيق",
      openWithFingerprint: "الدخول بالبصمة",
      tapHere: "اضغط هنا",
      slideTriangle: "اسحب المثلث إلى مكانه",
      slideDone: "جارٍ التحقق...",
      setupNeeded: "أكمل بيانات الحماية أولاً",
      phoneLabel: "رقم الهاتف",
      postalLabel: "الرمز البريدي",
      pinLabel: "رمزك الشخصي (4 أرقام + @ #)",
      pinOrderLabel: "ترتيب الرمزين (@ أروبا و # دياز)",
      pinRegisteredInProfile: "الكود الشخصي مسجّل في ملفك الشخصي ✓",
      pinMissingInProfile: "يجب تسجيل الكود الشخصي (4 أرقام + @/#) في ملفك الشخصي أولاً.",
      openProfileForPin: "فتح الملف الشخصي لتسجيل الكود",
      updateProfilePinBtn: "تغيير من الملف الشخصي",
      saveAndEnable: "حفظ وتفعيل",
      pinSafeZone: "تثبيت موقعي الآمن (GPS)",
      gpsActive: "تحقق موقع الهاتف مفعّل",
      gpsOff: "حماية المسافة متوقفة",
      box1: "آخر 3 أرقام من الهاتف",
      box2: "الرمز البريدي",
      box3: "الرمز الفوري",
      box4: "الرمز الشخصي (@/# + 4 أرقام)",
      expired: "انتهى الوقت — أعد المحاولة",
      restart: "إعادة المحاولة",
      wrongData: "بيانات التحقق غير صحيحة.",
      wrongPhoneOrPostal: "آخر 3 أرقام من الهاتف أو الرمز البريدي غير مطابق.",
      wrongInstant: "الرمز الفوري غير مطابق.",
      wrongPin: "الرمز الشخصي أو ترتيب (@ / #) غير صحيح.",
      missingPhone: "الرقم الهاتفي المسجّل غير مكتمل (8 أرقام على الأقل).",
      missingPin: "يرجى تسجيل الكود الشخصي في ملفك الشخصي أولاً.",
      missingPostal: "أدخل رمزاً بريديّاً صحيحاً (4 أرقام على الأقل).",
      outsideZone: "موقع الهاتف خارج المسافة المسموح بها.",
      gpsDenied: "يرجى السماح بتحديد الموقع (GPS) للمتابعة.",
      gpsError: "تعذر التحقق من موقع الهاتف (GPS).",
      gpsPinned: "تم تثبيت الموقع الآمن بنجاح.",
      bioBlocked: "المتصفح يمنع البصمة داخل المعاينة؛ تعمل عند فتح التطبيق على الهاتف (HTTPS).",
      bioUnsupported: "البصمة غير مدعومة أو غير مفعّلة على هذا الجهاز.",
      bioCancelled: "تم إلغاء التحقق بالبصمة.",
      bioError: "تعذر التحقق بالبصمة.",
      disableGuard: "إيقاف الحارس",
      close: "إغلاق",
      seniorsActive: "تم تفعيل وضع الكبار: الدخول بالبصمة مع حماية المسافة والرقم الهاتفي.",
      youngActive: "تم تفعيل وضع الشباب.",
      afterCodeLockLabel: "خيار القفل بعد فتح التطبيق",
      keepOpenOption: "تثبيت: يبقى مفتوحاً",
      lockAfter2MinOption: "يقفل بعد 10 دقائق",
      pinnedOpenShort: "مفتوح دائماً",
      showPin: "إظهار الرقم السري",
      hidePin: "إخفاء الرقم السري",
      step1Question: "هل تريد تفعيل الحارس للهاتف أم عدم تفعيله؟",
      activateGuardBtn: "نعم، تفعيل الحارس",
      activateGuardSub: "اختيار مدة القفل ثم التحقق بالكود والمثلث",
      declineGuardBtn: "عدم استخدام الحارس (بدون قفل)",
      declineGuardSub: "ترك التطبيق بدون قفل",
      step2Title: "اختر بين الإغلاق الوقتي (10 دقائق) أو تركه مفتوحاً",
      tempLockSub: "يُقفل تلقائياً بعد 10 دقائق",
      keepOpenSub: "يبقى التطبيق مفتوحاً دائماً",
      proceedVerifyYoung: "متابعة لإدخال الكودات",
      proceedVerifySeniors: "متابعة للدخول بالبصمة",
      backBtn: "رجوع",
      guardNowActiveTitle: "الحارس نشط الآن ✓",
      guardNowActiveTemp: "تم تفعيل الإغلاق الوقتي: سيُقفل التطبيق بعد 10 دقائق.",
      guardNowActiveKeep: "التطبيق مفتوح الآن بشكل مستمر.",
      returnToAppBtn: "العودة للتطبيق",
      slotLock: "إغلاق",
      slotOpen: "مفتوح",
      slotGuard: "الحارس",
      guardShieldTitle: "حارس حارس الهاتف",
      guardShieldSub: "تحقّق أولاً قبل تعديل إعدادات الحارس أو إيقافه",
      guardShieldUnlockKeepSub: "تحقّق لإلغاء الإغلاق الوقتي (10 دقائق) وإبقاء التطبيق مفتوحاً",
      guardShieldPassed: "تم فتح حارس الحارس ✓ يمكنك الآن التعديل أو الإيقاف.",
      tamperDetectedMsg: "تنبيه حارس الحارس: اشتباه في التلاعب أو الاختراق — أكمل التحقق الكامل للتحقيق.",
      bruteForceLocked: (secs: number) =>
        `تم رصد محاولات متكررة خاطئة: الحارس مغلق لحمايتك (${secs} ثانية).`,
      investigationSuccessTap: "تم التحقيق بنجاح — اضغط هنا",
      investigationModalTitle: "تم التحقيق بنجاح ✓",
      investigationModalBody:
        "تحقّق حارس الحارس من الكود الحالي وجميع المعلومات الشخصية وحساب Google وأعاد تأمين التطبيق.",
      investigationContinueBtn: "متابعة",
      suspProtocolTitle: "بروتوكول الاشتباه في القرصنة",
      suspProtocolDesc:
        "أملأ جميع معلوماتك الشخصية وسجّل الدخول بحساب Google، ثم أكمل كودات الحارس:",
      suspFullNameLabel: "الاسم الكامل",
      suspEmailLabel: "البريد الإلكتروني",
      suspPhoneLabel: "رقم الهاتف الكامل",
      suspPostalLabel: "العنوان البريدي الكامل",
      suspCountryLabel: "الدولة / البلد",
      suspRegionLabel: "الجهة / الولاية",
      suspCityLabel: "المدينة",
      suspGoogleBtn: "الدخول والتحقق بحساب Google",
      suspGoogleVerifiedBadge: "تم الدخول والتحقق عبر Google ✓",
      suspMissingAllPersonalInfo:
        "يرجى ملء جميع المعلومات الشخصية المطلوبة للمتابعة.",
      suspPersonalInfoMismatch:
        "المعلومات الشخصية المدخلة غير مطابقة لبيانات الحساب المسجّلة.",
      suspGoogleRequired:
        "يرجى تسجيل الدخول والتحقق عبر حساب Google أولاً.",
      suspGoogleWrongAccount:
        "حساب Google المختار لا يطابق البريد الإلكتروني المسجّل.",
      suspGoogleFailed:
        "تعذّر التحقق عبر حساب Google، يرجى المحاولة مرة أخرى.",
    };
  }, [lang]);

  const updateConfig = (patch: Partial<GuardConfig>): GuardConfig => {
    const next = { ...trustedConfigRef.current, ...patch };
    trustedConfigRef.current = next;
    saveGuardConfig(next);
    setConfig(next);
    return next;
  };

  const registerFailedAttempt = (reasonMsg: string) => {
    const attempts = (trustedConfigRef.current.failedAttempts ?? 0) + 1;
    let lockoutSeconds = 0;
    if (attempts >= 6) lockoutSeconds = 120;
    else if (attempts >= 3) lockoutSeconds = 30;
    const lockoutUntil = lockoutSeconds > 0 ? Date.now() + lockoutSeconds * 1000 : 0;
    updateConfig({ failedAttempts: attempts, lockoutUntil });
    if (attempts >= 2) {
      setTamperAlert(true);
    }
    if (lockoutSeconds > 0) {
      setLockoutRemaining(lockoutSeconds);
      resetYoungBoxes();
      resetSuspicionFields();
      setMsg({ type: "err", text: tx.bruteForceLocked(lockoutSeconds) });
    } else {
      setMsg({ type: "err", text: reasonMsg });
    }
  };

  const getBioError = (reason: Exclude<BiometricResult, { ok: true }>["reason"]) => {
    if (reason === "blocked") return tx.bioBlocked;
    if (reason === "unsupported") return tx.bioUnsupported;
    if (reason === "cancelled") return tx.bioCancelled;
    return tx.bioError;
  };

  const inYoungVerify =
    (config.enabled && !unlocked && config.mode === "young") ||
    (panelOpen && wizardStep === "verify" && pendingMode === "young") ||
    (panelOpen && wizardStep === "guard_shield" && config.mode === "young");

  const expectedPostal = (
    (panelOpen && wizardStep === "verify" ? setupPostal : config.postalCode) || inferredPostal
  ).replace(/\D/g, "");
  const expectedPhoneDigits = (
    (panelOpen && wizardStep === "verify" ? setupPhone : config.phone) || effectivePhone
  ).replace(/\D/g, "");
  const reqPhone = config.requirePhoneLast3 ?? true;
  const reqPostal = config.requirePostalCode ?? true;
  const reqInstant = config.requireInstantCode ?? true;
  const reqPin = config.requirePersonalPin ?? true;
  const reqSlider = config.requireSlider ?? true;
  const isAppCodeOnly = config.protectionMode === "app_code_only";

  const firstTwoFilled =
    (!reqPhone || boxPhone.length === 3) &&
    (!reqPostal || (expectedPostal.length > 0 && boxPostal.length >= expectedPostal.length));

  useEffect(() => {
    if (!inYoungVerify || isExpired || !reqInstant) return;
    if (firstTwoFilled && !timerStartedRef.current) {
      timerStartedRef.current = true;
      setRandomCode(generateThreeDigitCode());
      setCountdown(config.timeoutSeconds);
      setTimerActive(true);
    }
  }, [firstTwoFilled, inYoungVerify, config.timeoutSeconds, isExpired, reqInstant]);

  useEffect(() => {
    if (!timerActive || !inYoungVerify || isExpired) return;
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, inYoungVerify, isExpired]);

  const resetSuspicionFields = () => {
    setSuspFullName("");
    setSuspEmail("");
    setSuspPhone("");
    setSuspPostalAddress("");
    setSuspCountry("");
    setSuspCity("");
    setSuspGoogleVerified(false);
    setSuspGoogleVerifiedEmail("");
  };

  const resetYoungBoxes = () => {
    setBoxPhone("");
    setBoxPostal("");
    setBoxRandom("");
    setBoxPin("");
    setBoxPinOrder("at_hash");
    setShowBoxPin(false);
    setRandomCode("");
    setTimerActive(false);
    setIsExpired(false);
    setCountdown(config.timeoutSeconds);
    timerStartedRef.current = false;
    setMsg(null);
  };

  const unlockMode: UnlockPersistenceMode = config.unlockPersistence ?? "keep_open";

  const markUnlocked = (
    fromWizard = false,
    activeCfg?: GuardConfig,
    viaSuspicion = false
  ) => {
    trustedUnlockedRef.current = true;
    setUnlocked(true);
    setTamperAlert(false);
    setBioBlockedInEnv(false);
    resetYoungBoxes();
    resetSuspicionFields();
    if (fromWizard) {
      setWizardStep("active_done");
    } else if (viaSuspicion) {
      setPanelOpen(false);
      setPostUnlockNotice(false);
      setInvestigationBanner(true);
    } else {
      setPanelOpen(false);
      setPostUnlockNotice(true);
    }
    try {
      writeSessionUnlockProof(activeCfg ?? trustedConfigRef.current);
      if (unlockMode === "lock_2min") {
        const deadline = Date.now() + TIMED_LOCK_DURATION_MS;
        sessionStorage.setItem(STORAGE_LOCK_DEADLINE_KEY, String(deadline));
        setAutoLockRemaining(TIMED_LOCK_SECONDS);
      } else {
        sessionStorage.removeItem(STORAGE_LOCK_DEADLINE_KEY);
        setAutoLockRemaining(null);
      }
    } catch {
      // ignore
    }
  };

  const handleReturnToAppAfterActive = () => {
    setPanelOpen(false);
    setPostUnlockNotice(false);
    setWizardStep("choice");
    if (unlockMode === "lock_2min") {
      try {
        const deadline = Date.now() + TIMED_LOCK_DURATION_MS;
        sessionStorage.setItem(STORAGE_LOCK_DEADLINE_KEY, String(deadline));
        setAutoLockRemaining(TIMED_LOCK_SECONDS);
      } catch {
        // ignore
      }
    }
  };

  const lockNow = () => {
    const fresh = loadGuardConfig();
    if (!isAnyProtectionEnabled(fresh)) return;
    trustedUnlockedRef.current = false;
    setUnlocked(false);
    setPanelOpen(false);
    setPostUnlockNotice(false);
    setBioBlockedInEnv(false);
    setAutoLockRemaining(null);
    setBarcodeVerified(false);
    setBarcodeInput("");
    setRecoveredBarcode("");
    resetYoungBoxes();
    resetSuspicionFields();
    setMsg(null);
    clearSessionUnlockProof();
  };

  const setUnlockPersistenceMode = (mode: UnlockPersistenceMode) => {
    updateConfig({ unlockPersistence: mode });
    if (config.enabled && unlocked) {
      try {
        if (mode === "lock_2min") {
          const deadline = Date.now() + TIMED_LOCK_DURATION_MS;
          sessionStorage.setItem(STORAGE_LOCK_DEADLINE_KEY, String(deadline));
          setAutoLockRemaining(TIMED_LOCK_SECONDS);
        } else {
          sessionStorage.removeItem(STORAGE_LOCK_DEADLINE_KEY);
          setAutoLockRemaining(null);
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (!isSignedIn || !config.enabled || !unlocked || unlockMode !== "lock_2min") {
      setAutoLockRemaining(null);
      return;
    }
    let deadline = 0;
    try {
      const raw = sessionStorage.getItem(STORAGE_LOCK_DEADLINE_KEY);
      deadline = raw ? Number(raw) : 0;
      if (!deadline || Number.isNaN(deadline)) {
        deadline = Date.now() + TIMED_LOCK_DURATION_MS;
        sessionStorage.setItem(STORAGE_LOCK_DEADLINE_KEY, String(deadline));
      }
    } catch {
      deadline = Date.now() + TIMED_LOCK_DURATION_MS;
    }

    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setAutoLockRemaining(left);
      if (left <= 0) {
        trustedUnlockedRef.current = false;
        setUnlocked(false);
        setBioBlockedInEnv(false);
        setAutoLockRemaining(null);
        resetYoungBoxes();
        setMsg(null);
        clearSessionUnlockProof();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, config.enabled, unlocked, unlockMode]);

  // Listen to HeaderGuardControl events and force-relock signals
  useEffect(() => {
    const onOpenSettings = () => {
      setMsg(null);
      resetYoungBoxes();
      if (trustedConfigRef.current.enabled) {
        setShieldPurpose("open_settings");
        setWizardStep("guard_shield");
      } else {
        setWizardStep("choice");
      }
      setPanelOpen(true);
    };
    const onLockNow = () => lockNow();
    const onTogglePersistence = () => {
      const cur = trustedConfigRef.current;
      if (!cur.enabled) {
        onOpenSettings();
        return;
      }
      if ((cur.unlockPersistence ?? "keep_open") === "lock_2min") {
        setMsg(null);
        resetYoungBoxes();
        setShieldPurpose("switch_keep_open");
        setWizardStep("guard_shield");
        setPanelOpen(true);
      } else {
        setUnlockPersistenceMode("lock_2min");
      }
    };
    const onDisable = () => handleDisableGuard();
    const onForceRelock = () => {
      const fresh = loadGuardConfig();
      trustedConfigRef.current = fresh;
      setConfig(fresh);
      if (isAnyProtectionEnabled(fresh)) {
        clearSessionUnlockProof();
        trustedUnlockedRef.current = false;
        setUnlocked(false);
        setPanelOpen(false);
        setPostUnlockNotice(false);
        setBarcodeVerified(false);
        setBarcodeInput("");
        resetYoungBoxes();
        setMsg(null);
      }
    };
    window.addEventListener(GUARD_OPEN_SETTINGS_EVENT, onOpenSettings);
    window.addEventListener(GUARD_LOCK_NOW_EVENT, onLockNow);
    window.addEventListener(GUARD_TOGGLE_PERSISTENCE_EVENT, onTogglePersistence);
    window.addEventListener(GUARD_DISABLE_EVENT, onDisable);
    window.addEventListener(GUARD_FORCE_RELOCK_EVENT, onForceRelock);
    return () => {
      window.removeEventListener(GUARD_OPEN_SETTINGS_EVENT, onOpenSettings);
      window.removeEventListener(GUARD_LOCK_NOW_EVENT, onLockNow);
      window.removeEventListener(GUARD_TOGGLE_PERSISTENCE_EVENT, onTogglePersistence);
      window.removeEventListener(GUARD_DISABLE_EVENT, onDisable);
      window.removeEventListener(GUARD_FORCE_RELOCK_EVENT, onForceRelock);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkSilentLocationIfNeeded = async (): Promise<boolean> => {
    if (!config.locationLockEnabled || config.homeLat == null || config.homeLng == null) {
      return true;
    }
    const loc = await verifyWithinSafeZone(
      config.homeLat,
      config.homeLng,
      config.locationRadiusMeters || 2000
    );
    if (!loc.ok) {
      setMsg({
        type: "err",
        text:
          loc.reason === "outside"
            ? tx.outsideZone
            : loc.reason === "denied"
              ? tx.gpsDenied
              : tx.gpsError,
      });
      return false;
    }
    return true;
  };

  const handlePinSafeZone = async () => {
    setMsg(null);
    setBusy(true);
    try {
      const pos = await requestCurrentPosition();
      if (!pos.ok) {
        setMsg({
          type: "err",
          text: pos.reason === "denied" ? tx.gpsDenied : tx.gpsError,
        });
        return;
      }
      updateConfig({
        locationLockEnabled: true,
        homeLat: pos.lat,
        homeLng: pos.lng,
      });
      setMsg({ type: "ok", text: tx.gpsPinned });
    } finally {
      setBusy(false);
    }
  };

  const openProfileForRegistration = () => {
    setPanelOpen(false);
    try {
      window.dispatchEvent(new CustomEvent(OPEN_PROFILE_EVENT));
    } catch {
      // Ignore event dispatch failure
    }
  };

  const handleActivateYoung = async () => {
    setMsg(null);
    const phoneDigits = setupPhone.replace(/\D/g, "");
    const postalDigits = setupPostal.replace(/\D/g, "");
    if (phoneDigits.length < 8) {
      setMsg({ type: "err", text: tx.missingPhone });
      return;
    }
    if (postalDigits.length < 4) {
      setMsg({ type: "err", text: tx.missingPostal });
      return;
    }
    const latestConfig = loadGuardConfig();
    if (!hasRegisteredPersonalPin(latestConfig)) {
      setMsg({ type: "err", text: tx.missingPin });
      return;
    }
    setPendingMode("young");
    resetYoungBoxes();
    setWizardStep("verify");
  };

  const handleActivateSeniors = async () => {
    setMsg(null);
    const phoneDigits = (setupPhone || effectivePhone).replace(/\D/g, "");
    if (phoneDigits.length < 8) {
      setMsg({ type: "err", text: tx.missingPhone });
      return;
    }
    setBusy(true);
    try {
      let credId = config.biometricCredId;
      if (!credId) {
        const reg = await registerBiometric(userName || appName, appName);
        if (!reg.ok) {
          setMsg({ type: "err", text: getBioError(reg.reason) });
          return;
        }
        credId = reg.credId;
        updateConfig({
          phone: (setupPhone || effectivePhone).trim(),
          biometricCredId: credId,
        });
      }
      setPendingMode("seniors");
      setMsg(null);
      setWizardStep("verify");
    } finally {
      setBusy(false);
    }
  };

  const handleDisableGuard = () => {
    updateConfig({ enabled: false, failedAttempts: 0, lockoutUntil: 0 });
    trustedUnlockedRef.current = true;
    setUnlocked(true);
    setTamperAlert(false);
    setPanelOpen(false);
    setPostUnlockNotice(false);
    setWizardStep("choice");
    setBioBlockedInEnv(false);
    setAutoLockRemaining(null);
    resetSuspicionFields();
    setMsg(null);
    clearSessionUnlockProof();
  };

  const handleSuspicionGoogleSignIn = async () => {
    setMsg(null);
    if (lockoutRemaining > 0) {
      setMsg({ type: "err", text: tx.bruteForceLocked(lockoutRemaining) });
      return;
    }
    setSuspGoogleBusy(true);
    try {
      const cred = auth.currentUser
        ? await reauthenticateWithPopup(auth.currentUser, googleProvider)
        : await signInWithPopup(auth, googleProvider);
      const signedEmail = (cred.user.email || "").trim().toLowerCase();
      const expectedEmail = userEmail.trim().toLowerCase();
      if (expectedEmail && signedEmail !== expectedEmail) {
        setSuspGoogleVerified(false);
        setSuspGoogleVerifiedEmail("");
        registerFailedAttempt(tx.suspGoogleWrongAccount);
        return;
      }
      setSuspGoogleVerified(true);
      setSuspGoogleVerifiedEmail(cred.user.email || userEmail);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setSuspGoogleVerified(false);
      setSuspGoogleVerifiedEmail("");
      if (code === "auth/user-mismatch") {
        registerFailedAttempt(tx.suspGoogleWrongAccount);
      } else {
        setMsg({ type: "err", text: tx.suspGoogleFailed });
      }
    } finally {
      setSuspGoogleBusy(false);
    }
  };

  const verifySuspicionIdentityIfNeeded = (target: VerifyTarget): boolean => {
    if (!tamperAlert || target === "wizard_activate") return true;
    const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
    const digitsOnly = (s: string) => s.replace(/\D/g, "");

    const phoneDigitsEntered = digitsOnly(suspPhone);
    if (
      suspFullName.trim().length < 2 ||
      !suspEmail.trim().includes("@") ||
      phoneDigitsEntered.length < 6 ||
      suspPostalAddress.trim().length < 3 ||
      suspCountry.trim().length < 2 ||
      suspCity.trim().length < 1
    ) {
      setMsg({ type: "err", text: tx.suspMissingAllPersonalInfo });
      return false;
    }

    if (userName.trim() && norm(suspFullName) !== norm(userName)) {
      registerFailedAttempt(tx.suspPersonalInfoMismatch);
      return false;
    }
    if (userEmail.trim() && norm(suspEmail) !== norm(userEmail)) {
      registerFailedAttempt(tx.suspPersonalInfoMismatch);
      return false;
    }
    if (expectedPhoneDigits.length >= 6) {
      const exactMatch = phoneDigitsEntered === expectedPhoneDigits;
      const tailMatch =
        phoneDigitsEntered.length >= 8 &&
        expectedPhoneDigits.length >= 8 &&
        phoneDigitsEntered.slice(-8) === expectedPhoneDigits.slice(-8);
      if (!exactMatch && !tailMatch) {
        registerFailedAttempt(tx.suspPersonalInfoMismatch);
        return false;
      }
    }
    if (postalAddress.trim() && norm(suspPostalAddress) !== norm(postalAddress)) {
      registerFailedAttempt(tx.suspPersonalInfoMismatch);
      return false;
    }
    if (userCountry.trim() && norm(suspCountry) !== norm(userCountry)) {
      registerFailedAttempt(tx.suspPersonalInfoMismatch);
      return false;
    }
    if (userCity.trim() && norm(suspCity) !== norm(userCity)) {
      registerFailedAttempt(tx.suspPersonalInfoMismatch);
      return false;
    }
    if (!suspGoogleVerified) {
      setMsg({ type: "err", text: tx.suspGoogleRequired });
      return false;
    }
    return true;
  };

  const runVerifyYoung = async (target: VerifyTarget = "unlock_app") => {
    setMsg(null);
    if (lockoutRemaining > 0) {
      setMsg({ type: "err", text: tx.bruteForceLocked(lockoutRemaining) });
      return;
    }
    if (!verifySuspicionIdentityIfNeeded(target)) {
      return;
    }
    if (isExpired) {
      setMsg({ type: "err", text: tx.expired });
      return;
    }
    setBusy(true);
    try {
      const latestConfig = loadGuardConfig();
      const usePhone = latestConfig.requirePhoneLast3 ?? true;
      const usePostal = latestConfig.requirePostalCode ?? true;
      const useInstant = latestConfig.requireInstantCode ?? true;
      const usePin = latestConfig.requirePersonalPin ?? true;
      const last3 = expectedPhoneDigits.slice(-3);

      // Barcode verification check when enabled
      if (latestConfig.barcodeEnabled && target === "unlock_app" && !barcodeVerified) {
        const bcOk = await verifyBarcodePass(barcodeInput);
        if (!bcOk) {
          registerFailedAttempt(
            lang === "ar"
              ? "كود البار غير صحيح أو مفقود."
              : lang === "en"
                ? "Invalid or missing barcode pass."
                : "Code-barres invalide ou manquant."
          );
          return;
        }
        setBarcodeVerified(true);
      }

      if (usePhone && boxPhone !== last3) {
        registerFailedAttempt(tx.wrongPhoneOrPostal);
        return;
      }
      if (usePostal && boxPostal.replace(/\D/g, "") !== expectedPostal) {
        registerFailedAttempt(tx.wrongPhoneOrPostal);
        return;
      }
      if (useInstant && (!randomCode || boxRandom !== randomCode)) {
        registerFailedAttempt(tx.wrongInstant);
        return;
      }
      const scopeEmail = (latestConfig.pinScopeEmail ?? config.pinScopeEmail ?? userEmail)
        .trim()
        .toLowerCase();
      const targetPinHash = latestConfig.pinHash || config.pinHash;

      if (usePin) {
        const appCodeOk = hasAppPin(latestConfig)
          ? await verifyAppPin(boxPin.trim(), scopeEmail)
          : false;
        let personalOk = false;
        if (!appCodeOk && targetPinHash) {
          const formattedPin = formatPersonalCode(boxPin.trim(), boxPinOrder);
          const pinHash = await sha256Hex(`${last3}|${scopeEmail}|${formattedPin}`);
          personalOk = timingSafeEqualHex(pinHash, targetPinHash);
        }
        if (!appCodeOk && !personalOk) {
          registerFailedAttempt(tx.wrongPin);
          return;
        }
      }
      const gpsOk = await checkSilentLocationIfNeeded();
      if (!gpsOk) return;
      if (target === "guard_shield") {
        const wasShieldSuspicion = tamperAlert;
        updateConfig({ failedAttempts: 0, lockoutUntil: 0 });
        setTamperAlert(false);
        resetYoungBoxes();
        resetSuspicionFields();
        if (shieldPurpose === "switch_keep_open") {
          setUnlockPersistenceMode("keep_open");
          setPanelOpen(false);
          if (wasShieldSuspicion) setInvestigationBanner(true);
        } else {
          setWizardStep("choice");
          setMsg({ type: "ok", text: tx.guardShieldPassed });
        }
        return;
      }
      const wasSuspicion = tamperAlert;
      const fromWizard = target === "wizard_activate";
      let updatedCfg: GuardConfig | undefined;
      if (fromWizard) {
        const postalDigits = setupPostal.replace(/\D/g, "");
        updatedCfg = updateConfig({
          enabled: true,
          mode: "young",
          phone: setupPhone.trim() || effectivePhone,
          postalCode: postalDigits || expectedPostal,
          pinHash: targetPinHash,
          pinVersion: latestConfig.pinVersion ?? 2,
          pinScopeEmail: scopeEmail,
          failedAttempts: 0,
          lockoutUntil: 0,
        });
      } else {
        updatedCfg = updateConfig({ failedAttempts: 0, lockoutUntil: 0 });
      }
      markUnlocked(fromWizard, updatedCfg, wasSuspicion);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySeniors = async (target: VerifyTarget = "unlock_app") => {
    setMsg(null);
    if (lockoutRemaining > 0) {
      setMsg({ type: "err", text: tx.bruteForceLocked(lockoutRemaining) });
      return;
    }
    if (!verifySuspicionIdentityIfNeeded(target)) {
      return;
    }
    setBioBlockedInEnv(false);
    setBusy(true);
    try {
      const res = await verifyBiometric(config.biometricCredId);
      if (!res.ok) {
        if (res.reason === "blocked" || res.reason === "unsupported") {
          setBioBlockedInEnv(true);
        }
        setMsg({ type: "err", text: getBioError(res.reason) });
        return;
      }
      if (expectedPhoneDigits.length < 8) {
        setMsg({ type: "err", text: tx.missingPhone });
        return;
      }
      const gpsOk = await checkSilentLocationIfNeeded();
      if (!gpsOk) return;
      if (target === "guard_shield") {
        const wasShieldSuspicion = tamperAlert;
        updateConfig({ failedAttempts: 0, lockoutUntil: 0 });
        setTamperAlert(false);
        resetYoungBoxes();
        resetSuspicionFields();
        if (shieldPurpose === "switch_keep_open") {
          setUnlockPersistenceMode("keep_open");
          setPanelOpen(false);
          if (wasShieldSuspicion) setInvestigationBanner(true);
        } else {
          setWizardStep("choice");
          setMsg({ type: "ok", text: tx.guardShieldPassed });
        }
        return;
      }
      const wasSuspicion = tamperAlert;
      const fromWizard = target === "wizard_activate";
      const updatedCfg = fromWizard
        ? updateConfig({
            enabled: true,
            mode: "seniors",
            phone: (setupPhone || effectivePhone).trim(),
            failedAttempts: 0,
            lockoutUntil: 0,
          })
        : updateConfig({ failedAttempts: 0, lockoutUntil: 0 });
      markUnlocked(fromWizard, updatedCfg, wasSuspicion);
    } finally {
      setBusy(false);
    }
  };

  // Keep visitor sign-in screen clear before the user authenticates
  if (!isSignedIn) {
    return <>{children}</>;
  }

  const renderSuspicionRecoveryBlock = (target: VerifyTarget) => {
    if (!tamperAlert || target === "wizard_activate") return null;
    return (
      <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/50 space-y-2.5 text-start [color-scheme:dark]">
        <div className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-rose-200">{tx.suspProtocolTitle}</div>
            <p className="text-[11px] text-rose-200/85 leading-snug">{tx.suspProtocolDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 flex items-center gap-1">
              <User className="w-3 h-3 text-rose-300 shrink-0" />
              <span>{tx.suspFullNameLabel}</span>
            </span>
            <input
              type="text"
              name="susp_full_name"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspFullName}
              onChange={(e) => setSuspFullName(e.target.value)}
              placeholder="••••••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 flex items-center gap-1">
              <Mail className="w-3 h-3 text-rose-300 shrink-0" />
              <span>{tx.suspEmailLabel}</span>
            </span>
            <input
              type="email"
              name="susp_email"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspEmail}
              onChange={(e) => setSuspEmail(e.target.value)}
              placeholder="••••@••••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 flex items-center gap-1">
              <Phone className="w-3 h-3 text-rose-300 shrink-0" />
              <span>{tx.suspPhoneLabel}</span>
            </span>
            <input
              type="tel"
              name="susp_phone"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspPhone}
              onChange={(e) => setSuspPhone(e.target.value)}
              placeholder="••••••••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-rose-300 shrink-0" />
              <span>{tx.suspPostalLabel}</span>
            </span>
            <input
              type="text"
              name="susp_postal_address"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspPostalAddress}
              onChange={(e) => setSuspPostalAddress(e.target.value)}
              placeholder="••••••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 flex items-center gap-1 truncate">
              <Globe2 className="w-3 h-3 text-rose-300 shrink-0" />
              <span className="truncate">{tx.suspCountryLabel}</span>
            </span>
            <input
              type="text"
              name="susp_country"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspCountry}
              onChange={(e) => setSuspCountry(e.target.value)}
              placeholder="•••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10.5px] text-slate-300 truncate block">{tx.suspCityLabel}</span>
            <input
              type="text"
              name="susp_city"
              autoComplete="off"
              disabled={lockoutRemaining > 0}
              value={suspCity}
              onChange={(e) => setSuspCity(e.target.value)}
              placeholder="•••"
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={suspGoogleBusy || lockoutRemaining > 0}
          onClick={() => void handleSuspicionGoogleSignIn()}
          className={`w-full h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 border ${
            suspGoogleVerified
              ? "bg-emerald-600/25 border-emerald-400 text-emerald-200"
              : "bg-white hover:bg-slate-100 text-slate-900 border-white"
          }`}
        >
          {suspGoogleBusy ? (
            <div className="w-4 h-4 border-2 border-slate-400 border-t-slate-900 rounded-full animate-spin" />
          ) : suspGoogleVerified ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          <span className="truncate">
            {suspGoogleVerified
              ? `${tx.suspGoogleVerifiedBadge}${suspGoogleVerifiedEmail ? ` (${suspGoogleVerifiedEmail})` : ""}`
              : tx.suspGoogleBtn}
          </span>
        </button>
      </div>
    );
  };

  const handleRecoverLostBarcodeViaGoogle = async () => {
    setMsg(null);
    setBarcodeRecoverBusy(true);
    try {
      const cred = auth.currentUser
        ? await reauthenticateWithPopup(auth.currentUser, googleProvider)
        : await signInWithPopup(auth, googleProvider);
      const signedEmail = (cred.user.email || "").trim().toLowerCase();
      const expectedEmail = userEmail.trim().toLowerCase();
      if (expectedEmail && signedEmail !== expectedEmail) {
        registerFailedAttempt(tx.suspGoogleWrongAccount);
        return;
      }
      const freshToken = generateBarcodeToken();
      const updated = await saveBarcodePass(freshToken, true);
      trustedConfigRef.current = updated;
      setConfig(updated);
      setBarcodeInput(freshToken);
      setBarcodeVerified(true);
      setRecoveredBarcode(freshToken);
      setMsg({
        type: "ok",
        text:
          lang === "ar"
            ? "تم التحقق عبر Google وإعادة توليد كود بار جديد! احفظه الآن."
            : lang === "en"
              ? "Verified with Google & regenerated a new barcode! Save it now."
              : "Vérifié avec Google et nouveau code-barres généré ! Sauvegardez-le.",
      });
    } catch {
      setMsg({ type: "err", text: tx.suspGoogleFailed });
    } finally {
      setBarcodeRecoverBusy(false);
    }
  };

  const handleFirstTimeAppPinActivate = async () => {
    setMsg(null);
    const d1 = firstTimePinDigits.replace(/\D/g, "").slice(0, 4);
    const d2 = firstTimePinConfirm.replace(/\D/g, "").slice(0, 4);
    if (d1.length !== 4 || d1 !== d2) {
      setMsg({
        type: "err",
        text:
          lang === "ar"
            ? "أدخل 4 أرقام متطابقة في الخانتين لتفعيل كود التطبيق."
            : lang === "en"
              ? "Enter 4 matching digits in both fields to activate your app PIN."
              : "Entrez 4 chiffres identiques pour activer le code de l’application.",
      });
      return;
    }
    setBusy(true);
    try {
      const updated = await saveAppPin(d1, userEmail);
      trustedConfigRef.current = updated;
      setConfig(updated);
      setFirstTimePinDigits("");
      setFirstTimePinConfirm("");
      markUnlocked(false, updated, false);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyBarcodeOnlyUnlock = async () => {
    setMsg(null);
    if (lockoutRemaining > 0) {
      setMsg({ type: "err", text: tx.bruteForceLocked(lockoutRemaining) });
      return;
    }
    setBusy(true);
    try {
      if (config.barcodeEnabled && !barcodeVerified) {
        const ok = await verifyBarcodePass(barcodeInput);
        if (!ok) {
          registerFailedAttempt(
            lang === "ar"
              ? "كود البار غير صحيح."
              : lang === "en"
                ? "Invalid barcode pass."
                : "Code-barres invalide."
          );
          return;
        }
        setBarcodeVerified(true);
      }
      if (hasAppPin(config) && !config.enabled) {
        const pinOk = await verifyAppPin(boxPin.trim(), userEmail);
        if (!pinOk) {
          registerFailedAttempt(tx.wrongPin);
          return;
        }
      }
      const gpsOk = await checkSilentLocationIfNeeded();
      if (!gpsOk) return;
      const updated = updateConfig({ failedAttempts: 0, lockoutUntil: 0 });
      markUnlocked(false, updated, false);
    } finally {
      setBusy(false);
    }
  };

  const renderBarcodeBlock = () => {
    if (!config.barcodeEnabled) return null;
    return (
      <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/40 space-y-2 text-start">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-indigo-200">
            {lang === "ar"
              ? "كود البار / QR"
              : lang === "en"
                ? "Barcode / QR Pass"
                : "Code-barres / QR"}
          </span>
          {barcodeVerified && (
            <span className="text-[10px] font-bold text-emerald-400">OK ✓</span>
          )}
        </div>
        <input
          type="text"
          dir="ltr"
          value={barcodeInput}
          onChange={(e) => setBarcodeInput(e.target.value.toUpperCase())}
          placeholder="VV-XXXX-XXXX-XXXX-XXXX"
          className="w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:border-indigo-400 outline-none"
        />
        {recoveredBarcode && (
          <div
            dir="ltr"
            className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-center font-mono text-xs font-extrabold text-emerald-300 select-all"
          >
            {recoveredBarcode}
          </div>
        )}
        <button
          type="button"
          disabled={barcodeRecoverBusy}
          onClick={() => void handleRecoverLostBarcodeViaGoogle()}
          className="w-full py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10.5px] font-bold text-indigo-200 cursor-pointer disabled:opacity-50"
        >
          {barcodeRecoverBusy
            ? "..."
            : lang === "ar"
              ? "فقدت كود البار؟ استرجاع عبر Google وتوليد كود جديد"
              : lang === "en"
                ? "Lost barcode? Recover via Google & regenerate"
                : "Code-barres perdu ? Récupérer via Google"}
        </button>
      </div>
    );
  };

  const renderVerificationBox = (modeToVerify: GuardMode, target: VerifyTarget) => {
    // App Code Only mode with no PIN registered yet -> first-time activation right inside lock screen!
    if (
      target === "unlock_app" &&
      isAppCodeOnly &&
      !hasAppPin(config) &&
      !hasRegisteredPersonalPin(config)
    ) {
      return (
        <div className="space-y-3 py-1">
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200 leading-snug">
            {lang === "ar"
              ? "لم تسجّل رمز التطبيق الشخصي (4 أرقام) بعد. يمكنك تفعيله الآن لأول مرة للدخول:"
              : lang === "en"
                ? "No 4-digit App PIN registered yet. Activate it now for the first time:"
                : "Aucun code PIN à 4 chiffres enregistré. Activez-le maintenant :"}
          </div>
          <div className="space-y-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={firstTimePinDigits}
              onChange={(e) => setFirstTimePinDigits(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={lang === "ar" ? "أدخل 4 أرقام جديدة" : "4 digits"}
              className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-lg tracking-[0.4em] text-white"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={firstTimePinConfirm}
              onChange={(e) => setFirstTimePinConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder={lang === "ar" ? "أعد إدخال الأرقام الأربعة" : "Confirm 4 digits"}
              className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-lg tracking-[0.4em] text-white"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleFirstTimeAppPinActivate()}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {lang === "ar" ? "تفعيل الكود وفتح التطبيق" : lang === "en" ? "Activate PIN & Unlock" : "Activer & Ouvrir"}
            </button>
          </div>
        </div>
      );
    }

    if (modeToVerify === "seniors") {
      return (
        <div className="space-y-3.5 text-center py-1">
          {renderSuspicionRecoveryBlock(target)}
          {target === "unlock_app" && renderBarcodeBlock()}
          <div className="flex flex-col items-center gap-2 pb-1">
            <div className="w-16 h-16 rounded-2xl bg-emerald-600/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Fingerprint className="w-9 h-9" />
            </div>
            <p className="text-sm font-bold text-white">{tx.openWithFingerprint}</p>
          </div>
          {target !== "guard_shield" && (
            <div className="space-y-1.5 text-start">
              <span className="block text-[11px] text-slate-300">{tx.afterCodeLockLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockPersistenceMode("keep_open")}
                  className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    unlockMode === "keep_open"
                      ? "bg-emerald-600 text-white border-emerald-400"
                      : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tx.keepOpenOption}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUnlockPersistenceMode("lock_2min")}
                  className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    unlockMode === "lock_2min"
                      ? "bg-amber-600 text-white border-amber-400"
                      : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tx.lockAfter2MinOption}</span>
                </button>
              </div>
            </div>
          )}
          {reqSlider ? (
            <SlideTriangleUnlock
              label={tx.slideTriangle}
              doneLabel={tx.slideDone}
              busy={busy}
              accent="emerald"
              icon={<Fingerprint className="w-5 h-5" />}
              onComplete={() => void handleVerifySeniors(target)}
            />
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleVerifySeniors(target)}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {tx.unlock}
            </button>
          )}
          <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              OK
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {config.locationLockEnabled ? tx.on : tx.off}
            </span>
          </div>
          {bioBlockedInEnv && target === "unlock_app" && (
            <button
              type="button"
              onClick={handleDisableGuard}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {tx.disableGuard}
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {renderSuspicionRecoveryBlock(target)}
        {target === "unlock_app" && renderBarcodeBlock()}
        {(reqPhone || reqPostal) && (
          <div className={`grid gap-2.5 [color-scheme:dark] ${reqPhone && reqPostal ? "grid-cols-2" : "grid-cols-1"}`}>
            {reqPhone && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-300">{tx.box1}</span>
                <input
                  type="text"
                  name="guard_phone_last3"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={3}
                  value={boxPhone}
                  onChange={(e) => setBoxPhone(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-base tracking-widest text-white"
                  placeholder="•••"
                />
              </label>
            )}
            {reqPostal && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-300">{tx.box2}</span>
                <input
                  type="text"
                  name="guard_postal_box"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={6}
                  value={boxPostal}
                  onChange={(e) => setBoxPostal(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-base tracking-widest text-white"
                  placeholder="•••••"
                />
              </label>
            )}
          </div>
        )}

        <div className="space-y-2.5 [color-scheme:dark]">
          {reqInstant && (
            <div className="grid grid-cols-2 gap-2.5 items-end">
              <div className="space-y-1">
                <span className="block text-[11px] text-slate-300 truncate">{tx.box3}</span>
                <div
                  className={`h-[42px] px-2.5 rounded-xl bg-slate-950 border flex items-center justify-between gap-1.5 ${
                    firstTwoFilled && randomCode ? "border-emerald-500/50" : "border-slate-700 opacity-60"
                  }`}
                >
                  <span className="font-mono text-base font-extrabold tracking-widest text-emerald-400">
                    {firstTwoFilled && randomCode ? randomCode : "•••"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 shrink-0">
                    <Hourglass className="w-3 h-3" />
                    {firstTwoFilled && randomCode ? `${countdown}s` : `${config.timeoutSeconds}s`}
                  </span>
                </div>
              </div>
              <label className="block space-y-1">
                <span className="block text-[11px] text-slate-300 truncate">{tx.box3}</span>
                <input
                  type="text"
                  name="guard_instant_code"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={3}
                  disabled={!firstTwoFilled || isExpired}
                  value={boxRandom}
                  onChange={(e) => setBoxRandom(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  className="w-full h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-base tracking-widest text-white disabled:opacity-40"
                  placeholder="•••"
                />
              </label>
            </div>
          )}

          {isExpired && (
            <button
              type="button"
              onClick={resetYoungBoxes}
              className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tx.restart}</span>
            </button>
          )}
          {reqPin && (
            <div className="space-y-1.5">
              <span className="block text-[11px] text-slate-300">
                {isAppCodeOnly
                  ? lang === "ar"
                    ? "كود التطبيق الشخصي (4 أرقام)"
                    : lang === "en"
                      ? "Personal App PIN (4 digits)"
                      : "Code personnel de l’app (4 chiffres)"
                  : tx.box4}
              </span>
              {!isAppCodeOnly && (
                <div dir="ltr" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isExpired}
                    onClick={() => setBoxPinOrder("at_hash")}
                    className={`py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                      boxPinOrder === "at_hash"
                        ? "bg-emerald-600 text-white border-emerald-400"
                        : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    @ •••• #
                  </button>
                  <button
                    type="button"
                    disabled={isExpired}
                    onClick={() => setBoxPinOrder("hash_at")}
                    className={`py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                      boxPinOrder === "hash_at"
                        ? "bg-emerald-600 text-white border-emerald-400"
                        : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    # •••• @
                  </button>
                </div>
              )}
              <div
                dir="ltr"
                className="flex items-center rounded-xl bg-slate-950 border border-slate-700 overflow-hidden"
              >
                {!isAppCodeOnly && (
                  <span className="px-3.5 py-2 font-mono text-base font-extrabold text-amber-300 bg-slate-900 border-r border-slate-700 shrink-0">
                    {boxPinOrder === "at_hash" ? "@" : "#"}
                  </span>
                )}
                <input
                  type="text"
                  name="guard_personal_pin"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={4}
                  disabled={isExpired}
                  value={boxPin}
                  onChange={(e) => setBoxPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className={`flex-1 min-w-0 px-3 py-2 bg-transparent text-center font-mono text-base tracking-[0.35em] text-white disabled:opacity-40 focus:outline-none ${
                    showBoxPin ? "" : "pin-mask-disc"
                  }`}
                  placeholder="••••"
                />
                <button
                  type="button"
                  disabled={isExpired}
                  onClick={() => setShowBoxPin((prev) => !prev)}
                  aria-label={showBoxPin ? tx.hidePin : tx.showPin}
                  title={showBoxPin ? tx.hidePin : tx.showPin}
                  className="px-2.5 py-2 text-slate-400 hover:text-white disabled:opacity-40 cursor-pointer shrink-0"
                >
                  {showBoxPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                {!isAppCodeOnly && (
                  <span className="px-3.5 py-2 font-mono text-base font-extrabold text-amber-300 bg-slate-900 border-l border-slate-700 shrink-0">
                    {boxPinOrder === "at_hash" ? "#" : "@"}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Post-code lock mode choice: keep open vs lock after 10 minutes */}
        {target !== "guard_shield" && (
          <div className="space-y-1 pt-0.5">
            <span className="block text-[11px] text-slate-300">{tx.afterCodeLockLabel}</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUnlockPersistenceMode("keep_open")}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  unlockMode === "keep_open"
                    ? "bg-emerald-600 text-white border-emerald-400"
                    : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                }`}
              >
                <Unlock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tx.keepOpenOption}</span>
              </button>
              <button
                type="button"
                onClick={() => setUnlockPersistenceMode("lock_2min")}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  unlockMode === "lock_2min"
                    ? "bg-amber-600 text-white border-amber-400"
                    : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                }`}
              >
                <Timer className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tx.lockAfter2MinOption}</span>
              </button>
            </div>
          </div>
        )}

        {lockoutRemaining > 0 && (
          <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/50 text-xs font-bold text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{tx.bruteForceLocked(lockoutRemaining)}</span>
          </div>
        )}

        <div className="pt-1">
          {reqSlider ? (
            <SlideTriangleUnlock
              label={tx.slideTriangle}
              doneLabel={tx.slideDone}
              disabled={isExpired || lockoutRemaining > 0}
              busy={busy}
              accent={(!reqInstant || boxRandom.length === 3) && (!reqPin || boxPin.length === 4) ? "emerald" : "amber"}
              onComplete={() => void runVerifyYoung(target)}
            />
          ) : (
            <button
              type="button"
              disabled={busy || isExpired || lockoutRemaining > 0}
              onClick={() => void runVerifyYoung(target)}
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Unlock className="w-4 h-4" />
              <span>{busy ? tx.slideDone : tx.unlock}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  // Locked Gate Screen (covers Guard enabled OR standalone App PIN / Barcode / GPS)
  if (isAnyProtectionEnabled(config) && !unlocked) {
    const standaloneOnly = !config.enabled;
    return (
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      >
        <div className="w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-3 sm:space-y-4 my-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              {config.mode === "seniors" ? (
                <Fingerprint className="w-6 h-6 text-emerald-400" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white truncate">{tx.guardTitle}</h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {standaloneOnly
                  ? lang === "ar"
                    ? "أكمل التحقق لفتح التطبيق"
                    : lang === "en"
                      ? "Verify to unlock the app"
                      : "Vérifiez pour ouvrir l’application"
                  : config.mode === "seniors"
                    ? tx.seniorsDesc
                    : isAppCodeOnly
                      ? lang === "ar"
                        ? "وضع كود التطبيق الشخصي"
                        : lang === "en"
                          ? "App PIN mode"
                          : "Mode Code App"
                      : tx.youngDesc}
              </p>
            </div>
          </div>

          {tamperAlert && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-600/20 border border-rose-500/50 text-xs font-bold text-rose-200">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{tx.tamperDetectedMsg}</span>
            </div>
          )}

          {config.locationLockEnabled && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{tx.gpsActive}</span>
            </div>
          )}

          {standaloneOnly ? (
            <div className="space-y-3">
              {renderBarcodeBlock()}
              {hasAppPin(config) && (
                <div className="space-y-1.5">
                  <span className="block text-[11px] text-slate-300">
                    {lang === "ar"
                      ? "رمز القفل الشخصي للتطبيق (4 أرقام)"
                      : lang === "en"
                        ? "App Lock PIN (4 digits)"
                        : "Code PIN de l’app (4 chiffres)"}
                  </span>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={boxPin}
                    onChange={(e) => setBoxPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="••••"
                    className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-center font-mono text-lg tracking-[0.4em] text-white"
                  />
                </div>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVerifyBarcodeOnlyUnlock()}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Unlock className="w-4 h-4" />
                <span>{tx.unlock}</span>
              </button>
            </div>
          ) : (
            renderVerificationBox(config.mode, "unlock_app")
          )}

          {msg && (
            <div
              className={`px-3 py-2 rounded-xl text-xs flex items-center gap-2 border ${
                msg.type === "ok"
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                  : "bg-rose-500/15 border-rose-500/40 text-rose-200"
              }`}
            >
              {msg.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{msg.text}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Post-unlock "Guard active" screen before returning to app
  if (config.enabled && postUnlockNotice) {
    return (
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-2xl text-center space-y-5">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-9 h-9" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-white">{tx.guardNowActiveTitle}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {unlockMode === "lock_2min" ? tx.guardNowActiveTemp : tx.guardNowActiveKeep}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReturnToAppAfterActive}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{tx.returnToAppBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  // Unlocked App + Compact Floating Customer Guard Button & Settings Modal
  // Placed on opposite corner from ScrollArrows (`bottom-4 end-3 sm:end-5`) so they never overlap.
  return (
    <>
      {children}

      {investigationBanner && (
        <div
          dir={isRtl ? "rtl" : "ltr"}
          className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1.5rem)]"
        >
          <button
            type="button"
            onClick={() => {
              setInvestigationBanner(false);
              setInvestigationDetailOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-2xl border-2 border-emerald-300 flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{tx.investigationSuccessTap}</span>
          </button>
        </div>
      )}

      {investigationDetailOpen && (
        <div
          dir={isRtl ? "rtl" : "ltr"}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInvestigationDetailOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900 text-white border border-emerald-500/40 shadow-2xl p-5 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">{tx.investigationModalTitle}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{tx.investigationModalBody}</p>
            </div>
            <button
              type="button"
              onClick={() => setInvestigationDetailOpen(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer"
            >
              {tx.investigationContinueBtn}
            </button>
          </div>
        </div>
      )}


      {panelOpen && (
        <div
          dir={isRtl ? "rtl" : "ltr"}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-start justify-center p-4 overflow-y-auto"
          onClick={() => setPanelOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl p-5 my-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {wizardStep !== "choice" &&
                  wizardStep !== "active_done" &&
                  wizardStep !== "guard_shield" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMsg(null);
                        setWizardStep(wizardStep === "verify" ? "duration_setup" : "choice");
                      }}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                      aria-label={tx.backBtn}
                    >
                      {isRtl ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronLeft className="w-4 h-4" />
                      )}
                    </button>
                  )}
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {wizardStep === "guard_shield" ? tx.guardShieldTitle : tx.guardTitle}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {tx.optional} · {config.enabled ? tx.on : tx.off}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                aria-label={tx.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {wizardStep === "guard_shield" && (
              <div className="space-y-3">
                {tamperAlert && (
                  <div className="p-3 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-2 shadow-sm">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{tx.tamperDetectedMsg}</span>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    {shieldPurpose === "switch_keep_open"
                      ? tx.guardShieldUnlockKeepSub
                      : tx.guardShieldSub}
                  </span>
                </div>
                <div className="rounded-2xl bg-slate-900 text-white p-4 border border-emerald-500/30">
                  {renderVerificationBox(config.mode, "guard_shield")}
                </div>
              </div>
            )}

            {wizardStep === "choice" && (
              <div className="space-y-3 pt-1">
                <p className="text-sm font-bold text-slate-800">{tx.step1Question}</p>
                {config.enabled && (
                  <button
                    type="button"
                    onClick={handleDisableGuard}
                    className="w-full p-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-start shadow-md transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <Unlock className="w-6 h-6 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">{tx.disableGuard}</div>
                      <div className="text-xs text-rose-100 mt-0.5">{tx.declineGuardSub}</div>
                    </div>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMsg(null);
                    setWizardStep("duration_setup");
                  }}
                  className="w-full p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-start shadow-md transition-colors cursor-pointer flex items-center gap-3"
                >
                  <ShieldCheck className="w-6 h-6 shrink-0" />
                  <div>
                    <div className="text-sm font-bold">{tx.activateGuardBtn}</div>
                    <div className="text-xs text-emerald-100 mt-0.5">{tx.activateGuardSub}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleDisableGuard}
                  className="w-full p-4 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-800 hover:text-rose-800 border border-slate-200 hover:border-rose-200 text-start transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Unlock className="w-6 h-6 shrink-0 text-slate-500" />
                  <div>
                    <div className="text-sm font-bold">{tx.declineGuardBtn}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{tx.declineGuardSub}</div>
                  </div>
                </button>
              </div>
            )}

            {wizardStep === "duration_setup" && (
              <div className="space-y-3.5">
                {/* Step 2 primary choice: Temporary lock (2 min) vs Keep open */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800">{tx.step2Title}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setUnlockPersistenceMode("lock_2min")}
                      className={`p-3 rounded-xl text-start border-2 transition-colors cursor-pointer ${
                        unlockMode === "lock_2min"
                          ? "bg-amber-600 text-white border-amber-700"
                          : "bg-white text-slate-800 border-slate-200 hover:border-amber-300"
                      }`}
                    >
                      <Timer className="w-4 h-4 mb-1" />
                      <div className="text-xs font-bold">{tx.lockAfter2MinOption}</div>
                      <div className="text-[10.5px] opacity-85 mt-0.5">{tx.tempLockSub}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnlockPersistenceMode("keep_open")}
                      className={`p-3 rounded-xl text-start border-2 transition-colors cursor-pointer ${
                        unlockMode === "keep_open"
                          ? "bg-emerald-600 text-white border-emerald-700"
                          : "bg-white text-slate-800 border-slate-200 hover:border-emerald-300"
                      }`}
                    >
                      <Unlock className="w-4 h-4 mb-1" />
                      <div className="text-xs font-bold">{tx.keepOpenOption}</div>
                      <div className="text-[10.5px] opacity-85 mt-0.5">{tx.keepOpenSub}</div>
                    </button>
                  </div>
                </div>

                {/* Account details + Profile PIN check */}
                <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold text-slate-700">{tx.setupNeeded}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-600">{tx.phoneLabel}</span>
                      <input
                        type="tel"
                        value={setupPhone}
                        onChange={(e) => setSetupPhone(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-slate-600">{tx.postalLabel}</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={setupPostal}
                        onChange={(e) => setSetupPostal(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-mono"
                      />
                    </label>
                  </div>
                  <div className="space-y-2 p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{tx.pinLabel}</span>
                      </span>
                    </div>
                    {hasRegisteredPersonalPin(config) ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {tx.pinRegisteredInProfile}
                        </span>
                        <button
                          type="button"
                          onClick={openProfileForRegistration}
                          className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer shrink-0"
                        >
                          {tx.updateProfilePinBtn}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] font-medium text-amber-700">
                          {tx.pinMissingInProfile}
                        </p>
                        <button
                          type="button"
                          onClick={openProfileForRegistration}
                          className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{tx.openProfileForPin}</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {TIMEOUT_OPTIONS.map((secs) => (
                      <button
                        key={secs}
                        type="button"
                        onClick={() => updateConfig({ timeoutSeconds: secs })}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          config.timeoutSeconds === secs
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        {secs}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Independent Yes / No Toggles for All 5 Smart Guard Conditions */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800">
                    {lang === "ar"
                      ? "تخصيص شروط الحارس الذكي (نعم / لا)"
                      : lang === "en"
                        ? "Customize Guard Conditions (Yes / No)"
                        : "Conditions du garde (Oui / Non)"}
                  </div>
                  {(
                    [
                      {
                        key: "requirePhoneLast3" as const,
                        label:
                          lang === "ar"
                            ? "آخر 3 أرقام من الهاتف"
                            : lang === "en"
                              ? "Last 3 digits of phone"
                              : "3 derniers chiffres du téléphone",
                      },
                      {
                        key: "requirePostalCode" as const,
                        label:
                          lang === "ar"
                            ? "الرمز البريدي"
                            : lang === "en"
                              ? "Postal code"
                              : "Code postal",
                      },
                      {
                        key: "requireInstantCode" as const,
                        label:
                          lang === "ar"
                            ? "الكود اللحظي المتغير (3 أرقام)"
                            : lang === "en"
                              ? "Changing instant code (3 digits)"
                              : "Code instantané (3 chiffres)",
                      },
                      {
                        key: "requirePersonalPin" as const,
                        label:
                          lang === "ar"
                            ? "الكود الشخصي 4 أرقام مع @/#"
                            : lang === "en"
                              ? "Personal 4-digit PIN with @/#"
                              : "Code personnel 4 chiffres (@/#)",
                      },
                      {
                        key: "requireSlider" as const,
                        label:
                          lang === "ar"
                            ? "منزلق المثلث لفتح القفل"
                            : lang === "en"
                              ? "Triangle slider to unlock"
                              : "Curseur triangle pour ouvrir",
                      },
                    ] as const
                  ).map((item) => {
                    const active = config[item.key] ?? true;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-white border border-slate-200"
                      >
                        <span className="text-[11px] font-semibold text-slate-700 truncate">
                          {item.label}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateConfig({ [item.key]: true })}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                              active
                                ? "bg-emerald-600 text-white border-emerald-700"
                                : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            {lang === "ar" ? "نعم" : lang === "en" ? "Yes" : "Oui"}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateConfig({ [item.key]: false })}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                              !active
                                ? "bg-rose-600 text-white border-rose-700"
                                : "bg-slate-50 text-slate-500 border-slate-200"
                            }`}
                          >
                            {lang === "ar" ? "لا" : lang === "en" ? "No" : "Non"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* GPS Safe Zone */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      {config.locationLockEnabled ? tx.gpsActive : tx.gpsOff}
                    </span>
                    {config.locationLockEnabled && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ locationLockEnabled: false })}
                        className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        {tx.off}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {RADIUS_OPTIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => updateConfig({ locationRadiusMeters: r })}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          config.locationRadiusMeters === r
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        {r >= 1000 ? `${r / 1000} km` : `${r} m`}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handlePinSafeZone}
                    className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {tx.pinSafeZone}
                  </button>
                </div>

                {/* Exactly 2 Customer Mode Buttons -> Proceed to Step 3 */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleActivateYoung}
                    className="p-3.5 rounded-xl border-2 text-start transition-colors cursor-pointer bg-emerald-600 hover:bg-emerald-700 border-emerald-700 text-white"
                  >
                    <ShieldCheck className="w-5 h-5 mb-1.5" />
                    <div className="text-sm font-bold">{tx.youngMode}</div>
                    <div className="text-[10.5px] opacity-90 mt-0.5">{tx.proceedVerifyYoung}</div>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleActivateSeniors}
                    className="p-3.5 rounded-xl border-2 text-start transition-colors cursor-pointer bg-teal-700 hover:bg-teal-800 border-teal-800 text-white"
                  >
                    <Fingerprint className="w-5 h-5 mb-1.5" />
                    <div className="text-sm font-bold">{tx.seniorsMode}</div>
                    <div className="text-[10.5px] opacity-90 mt-0.5">{tx.proceedVerifySeniors}</div>
                  </button>
                </div>
              </div>
            )}

            {wizardStep === "verify" && (
              <div className="rounded-2xl bg-slate-900 text-white p-4 border border-emerald-500/30">
                {renderVerificationBox(pendingMode, "wizard_activate")}
              </div>
            )}

            {wizardStep === "active_done" && (
              <div className="rounded-2xl bg-slate-900 text-white p-5 border border-emerald-500/40 text-center space-y-4">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white">{tx.guardNowActiveTitle}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {unlockMode === "lock_2min" ? tx.guardNowActiveTemp : tx.guardNowActiveKeep}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReturnToAppAfterActive}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{tx.returnToAppBtn}</span>
                </button>
              </div>
            )}

            {msg && wizardStep !== "active_done" && (
              <div
                className={`px-3 py-2 rounded-xl text-xs border flex items-center gap-2 ${
                  msg.type === "ok"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                {msg.type === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                )}
                <span>{msg.text}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
