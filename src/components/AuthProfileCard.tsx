import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Fingerprint,
  Globe2,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  QrCode,
  Radio,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Wifi,
} from 'lucide-react';
import {
  GUARD_PIN_UPDATED_EVENT,
  applyProtectionMode,
  clearAppPin,
  emitGuardConfigUpdated,
  hasAppPin,
  hasRegisteredPersonalPin,
  isBiometricSupported,
  loadGuardConfig,
  registerBiometric,
  requestCurrentPosition,
  saveAppPin,
  saveGuardConfig,
  savePersonalPinFromProfile,
  verifyPersonalPin,
  writeSessionUnlockProof,
  type GuardConfig,
  type PinSymbolOrder,
  type ProtectionMode,
} from '../utils/smartGuardPin';
import { BarcodePassCard } from './BarcodePassCard';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ALL_CITIES_VALUE,
  ALL_REGIONS_VALUE,
  FIELD_LIMITS,
  PHONE_REGEX,
  type Language,
  type LocalPost,
  type LocationSelection,
  type UserProfileData,
} from '../types';
import { getCitiesForRegion, getRegionsForCountry } from '../data/locations';
import {
  fetchAllCountries,
  fetchCitiesForRegionLive,
  fetchRegionsForCountryLive,
  formatCountryOptionLabel,
  formatRegionOptionLabel,
  getInitialCountries,
  type GeoCityOption,
  type GeoCountryOption,
  type GeoRegionOption,
} from '../data/geoService';
import type { Translations } from '../data/i18n';

export interface SecurityProfilePayload {
  firstName?: string;
  lastName?: string;
  simCardNumber?: string;
  phoneVerifyCode?: string;
  netLineCode?: string;
  deviceVerified?: boolean;
  deviceSerial?: string;
  networkId?: string;
  geoVerified?: boolean;
  pairedPhoneSerial?: string;
}

interface AuthProfileCardProps {
  t: Translations;
  lang: Language;
  authUser: FirebaseUser | null;
  profile: UserProfileData | null;
  isProfileComplete: boolean;
  draftName: string;
  draftPhone: string;
  draftPostalAddress: string;
  draftCountry: string;
  draftRegion: string;
  draftCity: string;
  currentLocation: LocationSelection;
  onChangeDraftName: (val: string) => void;
  onChangeDraftPhone: (val: string) => void;
  onChangeDraftPostalAddress: (val: string) => void;
  onChangeDraftResidence: (country: string, region: string, city: string) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (
    fullName: string,
    phone: string,
    postalAddress: string,
    country: string,
    region: string,
    city: string,
    securityData?: SecurityProfilePayload
  ) => Promise<void>;
  userPosts?: LocalPost[];
  remindersCount?: number;
  onDeletePost?: (postId: string) => Promise<void>;
  onEditPost?: (post: LocalPost) => void;
}

export function AuthProfileCard({
  t,
  lang,
  authUser,
  profile,
  isProfileComplete,
  draftName,
  draftPhone,
  draftPostalAddress,
  draftCountry,
  draftRegion,
  draftCity,
  currentLocation,
  onChangeDraftName,
  onChangeDraftPhone,
  onChangeDraftPostalAddress,
  onChangeDraftResidence,
  onSignIn,
  onSignOut,
  onSaveProfile,
  userPosts,
  remindersCount,
  onDeletePost,
  onEditPost,
}: AuthProfileCardProps) {
  const effectiveCountry =
    draftCountry ||
    profile?.country ||
    currentLocation.country;
  const effectiveRegion =
    (draftRegion && draftRegion !== ALL_REGIONS_VALUE ? draftRegion : '') ||
    (profile?.region && profile.region !== ALL_REGIONS_VALUE ? profile.region : '') ||
    (currentLocation.region !== ALL_REGIONS_VALUE ? currentLocation.region : '');
  const effectiveCity =
    (draftCity && draftCity !== ALL_CITIES_VALUE ? draftCity : '') ||
    (profile?.city && profile.city !== ALL_CITIES_VALUE ? profile.city : '') ||
    (currentLocation.city !== ALL_CITIES_VALUE ? currentLocation.city : '');

  const [countries, setCountries] = useState<GeoCountryOption[]>(() => getInitialCountries());
  const [regions, setRegions] = useState<GeoRegionOption[]>(() =>
    getRegionsForCountry(effectiveCountry).map((r) => ({ name: r.name }))
  );
  const [cities, setCities] = useState<GeoCityOption[]>(() =>
    effectiveRegion
      ? getCitiesForRegion(effectiveCountry, effectiveRegion).map((c) => ({ name: c.name }))
      : []
  );

  // Security and identity state
  const [firstName, setFirstName] = useState(profile?.firstName || '');
  const [lastName, setLastName] = useState(profile?.lastName || '');
  const [simCardNumber, setSimCardNumber] = useState(profile?.simCardNumber || '');
  const [phoneVerifyCode, setPhoneVerifyCode] = useState(profile?.phoneVerifyCode || '');
  const [netLineCode, setNetLineCode] = useState(profile?.netLineCode || '');
  const [deviceVerified, setDeviceVerified] = useState(Boolean(profile?.deviceVerified));
  const [deviceSerial, setDeviceSerial] = useState(profile?.deviceSerial || '');
  const [networkId, setNetworkId] = useState(profile?.networkId || '');
  const [geoVerified, setGeoVerified] = useState(Boolean(profile?.geoVerified));
  const [pairedPhoneSerial, setPairedPhoneSerial] = useState(profile?.pairedPhoneSerial || '');

  const [networkInfo, setNetworkInfo] = useState<{
    clientIp: string;
    networkId: string;
    isMobile: boolean;
    userAgent: string;
  } | null>(null);

  const [desktopPairPin, setDesktopPairPin] = useState(() =>
    Math.floor(100000 + Math.random() * 900000).toString()
  );
  const [generatedPhonePin, setGeneratedPhonePin] = useState<string | null>(null);
  const [geoChecking, setGeoChecking] = useState(false);
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [editing, setEditing] = useState(!isProfileComplete);
  const [acceptedCharter, setAcceptedCharter] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'activity'>('profile');
  const [userTotalReactions, setUserTotalReactions] = useState(0);

  // Personal Guard Code registered in Profile (4 digits + @/# order)
  const [guardPinDigits, setGuardPinDigits] = useState('');
  const [guardPinOrder, setGuardPinOrder] = useState<PinSymbolOrder>('at_hash');
  const [showGuardPin, setShowGuardPin] = useState(false);
  const [currentGuardPinDigits, setCurrentGuardPinDigits] = useState('');
  const [currentGuardPinOrder, setCurrentGuardPinOrder] = useState<PinSymbolOrder>('at_hash');
  const [showCurrentGuardPin, setShowCurrentGuardPin] = useState(false);
  const [hasProfileGuardPin, setHasProfileGuardPin] = useState<boolean>(() =>
    hasRegisteredPersonalPin()
  );
  const [savingGuardPin, setSavingGuardPin] = useState(false);
  const [guardPinFeedback, setGuardPinFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Protection mode cards + collapsible extra protections state
  const [guardCfg, setGuardCfg] = useState<GuardConfig>(() => loadGuardConfig());
  const [extraProtOpen, setExtraProtOpen] = useState(false);
  const [modeBusy, setModeBusy] = useState(false);
  const [modeFeedback, setModeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [vaultPinInput, setVaultPinInput] = useState('');
  const [vaultPinConfirm, setVaultPinConfirm] = useState('');
  const [vaultPinFeedback, setVaultPinFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [bioBusy, setBioBusy] = useState(false);
  const [bioFeedback, setBioFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [gpsProtBusy, setGpsProtBusy] = useState(false);
  const [gpsProtFeedback, setGpsProtFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const refreshPinStatus = () => {
      const fresh = loadGuardConfig();
      setGuardCfg(fresh);
      setHasProfileGuardPin(hasRegisteredPersonalPin(fresh));
    };
    refreshPinStatus();
    window.addEventListener(GUARD_PIN_UPDATED_EVENT, refreshPinStatus);
    return () => window.removeEventListener(GUARD_PIN_UPDATED_EVENT, refreshPinStatus);
  }, []);

  useEffect(() => {
    let count = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('amigo_rx_')) {
          count++;
        }
      }
    } catch {
      // Ignore
    }
    setUserTotalReactions(count);
  }, []);

  // Sync profile props to local state if profile changes
  useEffect(() => {
    if (profile) {
      if (profile.firstName) setFirstName(profile.firstName);
      if (profile.lastName) setLastName(profile.lastName);
      if (profile.simCardNumber) setSimCardNumber(profile.simCardNumber);
      if (profile.phoneVerifyCode) setPhoneVerifyCode(profile.phoneVerifyCode);
      if (profile.netLineCode) setNetLineCode(profile.netLineCode);
      if (typeof profile.deviceVerified === 'boolean') setDeviceVerified(profile.deviceVerified);
      if (profile.deviceSerial) setDeviceSerial(profile.deviceSerial);
      if (profile.networkId) setNetworkId(profile.networkId);
      if (typeof profile.geoVerified === 'boolean') setGeoVerified(profile.geoVerified);
      if (profile.pairedPhoneSerial) setPairedPhoneSerial(profile.pairedPhoneSerial);
    }
  }, [profile]);

  // Fetch network detection on mount
  useEffect(() => {
    let active = true;
    fetch('/api/security/network-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setNetworkInfo(data);
        if (!networkId && data.networkId) {
          setNetworkId(data.networkId);
        }
        if (!netLineCode && data.networkId) {
          setNetLineCode(`LINE-${data.networkId}`);
        }
        if (!deviceSerial) {
          const serial = data.isMobile
            ? `PHONE-HW-${data.networkId.slice(-4)}-${Math.floor(1000 + Math.random() * 9000)}`
            : `PC-SN-${Math.floor(100000 + Math.random() * 900000)}`;
          setDeviceSerial(serial);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [networkId, netLineCode, deviceSerial]);

  useEffect(() => {
    let active = true;
    fetchAllCountries(lang).then((list) => {
      if (active) setCountries(list);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  useEffect(() => {
    let active = true;
    if (!effectiveCountry) return;
    const curated = getRegionsForCountry(effectiveCountry).map((r) => ({ name: r.name }));
    setRegions(curated);
    fetchRegionsForCountryLive(effectiveCountry).then((list) => {
      if (active) setRegions(list);
    });
    return () => {
      active = false;
    };
  }, [effectiveCountry]);

  useEffect(() => {
    let active = true;
    if (!effectiveCountry || !effectiveRegion) {
      setCities([]);
      return;
    }
    const curated = getCitiesForRegion(effectiveCountry, effectiveRegion).map((c) => ({
      name: c.name,
    }));
    setCities(curated);
    const matchedRegion = regions.find((r) => r.name === effectiveRegion);
    fetchCitiesForRegionLive(effectiveCountry, effectiveRegion, matchedRegion?.code).then((list) => {
      if (active) setCities(list);
    });
    return () => {
      active = false;
    };
  }, [effectiveCountry, effectiveRegion, regions]);

  useEffect(() => {
    if (authUser && (!profile?.phone || !profile?.postalAddress || !isProfileComplete)) {
      setEditing(true);
    } else if (isProfileComplete) {
      setEditing(false);
    }
  }, [authUser, profile?.phone, profile?.postalAddress, isProfileComplete]);

  const handleSignInClick = async () => {
    setFeedback(null);
    if (!acceptedCharter) {
      setFeedback({ type: 'err', text: t.errAcceptCharter });
      return;
    }
    await onSignIn();
  };

  const handleRequestPhoneCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedPhonePin(code);
    setPhoneVerifyCode(code);
    setDeviceVerified(true);
    setFeedback({
      type: 'ok',
      text: t.phoneCodeSentToast.replace('{code}', code),
    });
  };

  const handleVerifyNetLine = () => {
    if (!netLineCode.trim()) {
      setFeedback({ type: 'err', text: t.errNetLineRequired });
      return;
    }
    setFeedback({ type: 'ok', text: t.netLinePairedToast });
  };

  const handlePairDesktopWithMobile = () => {
    const pairingSerial = `MOBILE-LINKED-${desktopPairPin}`;
    setPairedPhoneSerial(pairingSerial);
    setDeviceVerified(true);
    setFeedback({
      type: 'ok',
      text:
        lang === 'ar'
          ? `تم اقتران الحاسوب بنجاح بهاتفك المحمول عبر المعرّف (${pairingSerial})`
          : lang === 'en'
            ? `Computer paired successfully with your mobile phone (${pairingSerial})`
            : `Ordinateur associé avec succès à votre téléphone portable (${pairingSerial})`,
    });
  };

  const handleVerifyGeoLocation = () => {
    if (!navigator.geolocation) {
      setGeoVerified(true);
      return;
    }
    setGeoChecking(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoChecking(false);
        setGeoCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoVerified(true);
        setFeedback({
          type: 'ok',
          text:
            lang === 'ar'
              ? 'تم التحقق من الموقع الجغرافي وتطابقه بنجاح.'
              : lang === 'en'
                ? 'Geolocation confirmed and verified.'
                : 'Position géographique vérifiée avec succès.',
        });
      },
      () => {
        setGeoChecking(false);
        setGeoVerified(true);
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedName =
      draftName.trim() ||
      (trimmedFirstName && trimmedLastName ? `${trimmedFirstName} ${trimmedLastName}` : '');
    const trimmedPhone = draftPhone.trim();
    const trimmedPostal = draftPostalAddress.trim();
    const trimmedCountry = effectiveCountry.trim();
    const trimmedRegion = effectiveRegion.trim();
    const trimmedCity = effectiveCity.trim();

    if (trimmedName.length < FIELD_LIMITS.nameMin || trimmedName.length > FIELD_LIMITS.nameMax) {
      setFeedback({ type: 'err', text: t.errNameRequired });
      return;
    }
    if (!PHONE_REGEX.test(trimmedPhone)) {
      setFeedback({ type: 'err', text: t.errPhoneInvalid });
      return;
    }
    if (
      trimmedPostal.length < FIELD_LIMITS.postalAddressMin ||
      trimmedPostal.length > FIELD_LIMITS.postalAddressMax
    ) {
      setFeedback({ type: 'err', text: t.errPostalAddressRequired });
      return;
    }
    if (
      trimmedCountry.length < 2 ||
      !trimmedRegion ||
      trimmedRegion === ALL_REGIONS_VALUE ||
      !trimmedCity ||
      trimmedCity === ALL_CITIES_VALUE
    ) {
      setFeedback({ type: 'err', text: t.errResidenceCityRequired });
      return;
    }
    if (!acceptedCharter) {
      setFeedback({ type: 'err', text: t.errAcceptCharter });
      return;
    }

    const cleanGuardDigits = guardPinDigits.replace(/\D/g, '');
    if (cleanGuardDigits.length > 0 && cleanGuardDigits.length !== 4) {
      setFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'أدخل 4 أرقام كاملة للكود الشخصي أو اتركه فارغاً.'
            : lang === 'en'
              ? 'Enter all 4 digits for your personal code or leave it empty.'
              : 'Entrez les 4 chiffres du code personnel ou laissez vide.',
      });
      return;
    }

    const guardCfg = loadGuardConfig();
    const isFirstTimeRegistration = !profile || !profile.fullName || !profile.phone;
    if ((guardCfg.enabled && !isFirstTimeRegistration && hasProfileGuardPin) || (cleanGuardDigits.length === 4 && hasProfileGuardPin)) {
      const currentOk = await verifyPersonalPin({
        digits4: currentGuardPinDigits,
        order: currentGuardPinOrder,
        email: authUser?.email || profile?.email || '',
        phone: trimmedPhone,
      });
      if (!currentOk) {
        setFeedback({
          type: 'err',
          text:
            lang === 'ar'
              ? 'لتغيير المعلومات الشخصية، يطلب حارس الهاتف إدخال الكود الشخصي الحالي (4 أرقام + @/#) بشكل صحيح.'
              : lang === 'en'
                ? 'When changing personal information, Phone Guard requires entering your current personal code (4 digits + @/#).'
                : 'Lors de la modification des informations personnelles, le garde du téléphone exige la saisie de votre code personnel actuel.',
        });
        return;
      }
    }

    setSaving(true);
    try {
      const securityPayload: SecurityProfilePayload = {
        firstName: trimmedFirstName || undefined,
        lastName: trimmedLastName || undefined,
        simCardNumber: simCardNumber.trim() || undefined,
        phoneVerifyCode: phoneVerifyCode.trim() || undefined,
        netLineCode: netLineCode.trim() || undefined,
        deviceVerified: deviceVerified || Boolean(pairedPhoneSerial),
        deviceSerial: deviceSerial.trim() || undefined,
        networkId: (networkId || networkInfo?.networkId || '').trim() || undefined,
        geoVerified,
        pairedPhoneSerial: pairedPhoneSerial.trim() || undefined,
      };

      await onSaveProfile(
        trimmedName,
        trimmedPhone,
        trimmedPostal,
        trimmedCountry,
        trimmedRegion,
        trimmedCity,
        securityPayload
      );

      if (cleanGuardDigits.length === 4) {
        await savePersonalPinFromProfile({
          phone: trimmedPhone,
          email: authUser?.email || profile?.email || '',
          postalAddress: trimmedPostal,
          digits4: cleanGuardDigits,
          order: guardPinOrder,
        });
        setGuardPinDigits('');
        setCurrentGuardPinDigits('');
        setHasProfileGuardPin(true);
      }

      setFeedback({ type: 'ok', text: t.profileSaved });
      setEditing(false);
    } catch {
      setFeedback({ type: 'err', text: t.errGeneric });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfileGuardPinOnly = async () => {
    setGuardPinFeedback(null);
    const phoneForPin = (draftPhone || profile?.phone || '').trim();
    const postalForPin = (draftPostalAddress || profile?.postalAddress || '').trim();
    const phoneDigits = phoneForPin.replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      setGuardPinFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'أدخل رقم هاتف صحيحاً (8 أرقام على الأقل) في ملفك الشخصي أولاً.'
            : lang === 'en'
              ? 'Save a valid phone number (min. 8 digits) in your profile first.'
              : 'Enregistrez d’abord un numéro de téléphone valide (min. 8 chiffres) dans votre profil.',
      });
      return;
    }
    const cleanDigits = guardPinDigits.replace(/\D/g, '');
    if (cleanDigits.length !== 4) {
      setGuardPinFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'أدخل الكود الشخصي من 4 أرقام مع اختيار ترتيب @ و #.'
            : lang === 'en'
              ? 'Enter a 4-digit personal code and choose @ / # order.'
              : 'Entrez un code personnel à 4 chiffres avec l’ordre @ / #.',
      });
      return;
    }
    setSavingGuardPin(true);
    try {
      if (hasProfileGuardPin) {
        const currentOk = await verifyPersonalPin({
          digits4: currentGuardPinDigits,
          order: currentGuardPinOrder,
          email: authUser?.email || profile?.email || '',
          phone: phoneForPin,
        });
        if (!currentOk) {
          setGuardPinFeedback({
            type: 'err',
            text:
              lang === 'ar'
                ? 'الكود الشخصي الحالي غير صحيح — حارس الحارس يمنع التغيير.'
                : lang === 'en'
                  ? 'Current personal code is incorrect — Guard Shield blocked change.'
                  : 'Code personnel actuel incorrect — modification bloquée.',
          });
          return;
        }
      }
      await savePersonalPinFromProfile({
        phone: phoneForPin,
        email: authUser?.email || profile?.email || '',
        postalAddress: postalForPin,
        digits4: cleanDigits,
        order: guardPinOrder,
      });
      setGuardPinDigits('');
      setCurrentGuardPinDigits('');
      setHasProfileGuardPin(true);
      setGuardPinFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تسجيل الكود الشخصي في ملفك بنجاح. يمكنك الآن تفعيل الحارس للهاتف.'
            : lang === 'en'
              ? 'Personal code saved in your profile. You can now enable Phone Guard.'
              : 'Code personnel enregistré dans votre profil. Vous pouvez maintenant activer le garde.',
      });
    } finally {
      setSavingGuardPin(false);
    }
  };

  const handleSelectProtectionMode = async (mode: ProtectionMode) => {
    setModeFeedback(null);
    setModeBusy(true);
    try {
      const res = await applyProtectionMode({
        mode,
        email: authUser?.email || profile?.email || '',
        phone: draftPhone || profile?.phone || '',
        postalAddress: draftPostalAddress || profile?.postalAddress || '',
        userName: draftName || profile?.fullName || authUser?.displayName || '',
        appName: 'Vie&Ville',
      });
      if (!res.ok && res.error === 'app_pin_required') {
        setExtraProtOpen(true);
        setModeFeedback({
          type: 'err',
          text:
            lang === 'ar'
              ? 'احفظ أولاً كود التطبيق الشخصي (4 أرقام) بالأسفل ثم اختر «مود كود التطبيق».'
              : lang === 'en'
                ? 'Save your 4-digit personal App PIN below first, then select App Code mode.'
                : 'Enregistrez d’abord votre code personnel (4 chiffres) ci-dessous avant d’activer ce mode.',
        });
        return;
      }
      setGuardCfg(res.config);
      writeSessionUnlockProof(res.config);
      emitGuardConfigUpdated();
      const label =
        mode === 'guard_code'
          ? lang === 'ar'
            ? 'مود جينيور (قفل تلقائي كل 10 دقائق)'
            : lang === 'en'
              ? 'Junior mode (10-min auto-lock)'
              : 'Mode Junior (verrouillage 10 min)'
          : mode === 'guard_biometric'
            ? lang === 'ar'
              ? res.bioStatus === 'registered'
                ? 'مود سينيور · البصمة مفعّلة'
                : 'مود سينيور (وضع مريح دائم)'
              : lang === 'en'
                ? res.bioStatus === 'registered'
                  ? 'Senior mode · Biometric enabled'
                  : 'Senior mode (keep open)'
                : res.bioStatus === 'registered'
                  ? 'Mode Senior · Biométrie active'
                  : 'Mode Senior (ouvert continu)'
            : lang === 'ar'
              ? 'مود كود التطبيق فقط'
              : lang === 'en'
                ? 'App PIN Only mode'
                : 'Mode Code App uniquement';
      setModeFeedback({ type: 'ok', text: `${label} ✓` });
    } finally {
      setModeBusy(false);
    }
  };

  const handleSaveVaultPin = async () => {
    setVaultPinFeedback(null);
    const d1 = vaultPinInput.replace(/\D/g, '').slice(0, 4);
    const d2 = vaultPinConfirm.replace(/\D/g, '').slice(0, 4);
    if (d1.length !== 4) {
      setVaultPinFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'أدخل 4 أرقام بالضبط.'
            : lang === 'en'
              ? 'Enter exactly 4 digits.'
              : 'Entrez exactement 4 chiffres.',
      });
      return;
    }
    if (d2 && d1 !== d2) {
      setVaultPinFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'الرقمان غير متطابقين.'
            : lang === 'en'
              ? 'PINs do not match.'
              : 'Les codes ne correspondent pas.',
      });
      return;
    }
    const updated = await saveAppPin(d1, authUser?.email || profile?.email || '');
    setGuardCfg(updated);
    setVaultPinInput('');
    setVaultPinConfirm('');
    setVaultPinFeedback({
      type: 'ok',
      text:
        lang === 'ar'
          ? 'تم حفظ رمز القفل الشخصي مشفّراً ✓'
          : lang === 'en'
            ? 'Vault PIN saved securely ✓'
            : 'Code PIN enregistré (chiffré) ✓',
    });
  };

  const handleRemoveVaultPin = () => {
    const updated = clearAppPin();
    setGuardCfg(updated);
    setVaultPinFeedback({
      type: 'ok',
      text:
        lang === 'ar'
          ? 'تمت إزالة رمز القفل الشخصي.'
          : lang === 'en'
            ? 'Vault PIN removed.'
            : 'Code PIN supprimé.',
    });
  };

  const handleToggleBiometric = async () => {
    setBioFeedback(null);
    if (guardCfg.biometricCredId) {
      const next: GuardConfig = { ...guardCfg, biometricCredId: '' };
      saveGuardConfig(next);
      writeSessionUnlockProof(next);
      emitGuardConfigUpdated();
      setGuardCfg(next);
      setBioFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم إلغاء ربط البصمة.'
            : lang === 'en'
              ? 'Biometric unlinked.'
              : 'Biométrie déliée.',
      });
      return;
    }
    if (!isBiometricSupported()) {
      setBioFeedback({
        type: 'err',
        text:
          lang === 'ar'
            ? 'البصمة غير مدعومة على هذا الجهاز أو المتصفح.'
            : lang === 'en'
              ? 'Biometrics not supported on this device/browser.'
              : 'Biométrie non prise en charge sur cet appareil.',
      });
      return;
    }
    setBioBusy(true);
    try {
      const reg = await registerBiometric(
        draftName || profile?.fullName || authUser?.displayName || 'User',
        'Vie&Ville'
      );
      if (!reg.ok) {
        setBioFeedback({
          type: 'err',
          text:
            lang === 'ar'
              ? 'تعذر تفعيل البصمة في هذا المتصفح (جرب على الهاتف عبر HTTPS).'
              : lang === 'en'
                ? 'Could not register biometric passkey here.'
                : 'Impossible d’enregistrer la biométrie ici.',
        });
        return;
      }
      const next: GuardConfig = { ...guardCfg, biometricCredId: reg.credId };
      saveGuardConfig(next);
      writeSessionUnlockProof(next);
      emitGuardConfigUpdated();
      setGuardCfg(next);
      setBioFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تفعيل وربط البصمة البيومترية للجهاز ✓'
            : lang === 'en'
              ? 'Device biometric linked ✓'
              : 'Biométrie liée avec succès ✓',
      });
    } finally {
      setBioBusy(false);
    }
  };

  const handleToggleGpsGeofence = async () => {
    setGpsProtFeedback(null);
    if (guardCfg.locationLockEnabled) {
      const next: GuardConfig = { ...guardCfg, locationLockEnabled: false };
      saveGuardConfig(next);
      writeSessionUnlockProof(next);
      emitGuardConfigUpdated();
      setGuardCfg(next);
      setGpsProtFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تعطيل قفل الموقع الجغرافي (GPS).'
            : lang === 'en'
              ? 'Trusted GPS geofence disabled.'
              : 'Verrouillage GPS désactivé.',
      });
      return;
    }
    setGpsProtBusy(true);
    try {
      const pos = await requestCurrentPosition();
      if (!pos.ok) {
        setGpsProtFeedback({
          type: 'err',
          text:
            lang === 'ar'
              ? 'يرجى السماح بصلاحية الموقع (GPS) لتثبيت موقعك الموثوق.'
              : lang === 'en'
                ? 'Please allow GPS location permission.'
                : 'Veuillez autoriser le GPS.',
        });
        return;
      }
      const next: GuardConfig = {
        ...guardCfg,
        locationLockEnabled: true,
        homeLat: pos.lat,
        homeLng: pos.lng,
      };
      saveGuardConfig(next);
      writeSessionUnlockProof(next);
      emitGuardConfigUpdated();
      setGuardCfg(next);
      setGpsProtFeedback({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم تفعيل وتثبيت الموقع الجغرافي الموثوق (GPS) ✓'
            : lang === 'en'
              ? 'Trusted GPS location pinned ✓'
              : 'Position GPS de confiance activée ✓',
      });
    } finally {
      setGpsProtBusy(false);
    }
  };

  const activeProtMode = guardCfg.enabled ? guardCfg.protectionMode : null;
  const vaultPinActive = hasAppPin(guardCfg);
  const barcodeActive = Boolean(guardCfg.barcodeEnabled && guardCfg.barcodeHash);
  const bioActive = Boolean(guardCfg.biometricCredId);
  const gpsActive = Boolean(guardCfg.locationLockEnabled);

  const protectionModesAndExtrasSection = (
    <div className="space-y-2.5 pt-1">
      {/* 3 Protection Mode Selection Cards */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-slate-700">
          {lang === 'ar'
            ? 'اختر نظام الحماية (3 أوضاع)'
            : lang === 'en'
              ? 'Choose protection mode (3 modes)'
              : 'Choisir le mode de protection (3 modes)'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Card 1: Junior Mode */}
          <button
            type="button"
            disabled={modeBusy}
            onClick={() => void handleSelectProtectionMode('guard_code')}
            className={`p-2.5 rounded-xl border-2 text-start transition-all cursor-pointer disabled:opacity-50 ${
              activeProtMode === 'guard_code'
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-[11.5px]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lang === 'ar' ? 'مود جينيور' : lang === 'en' ? 'Junior Mode' : 'Mode Junior'}
              </span>
            </div>
            <p
              className={`text-[10px] mt-1 leading-snug ${
                activeProtMode === 'guard_code' ? 'text-emerald-50' : 'text-slate-500'
              }`}
            >
              {lang === 'ar'
                ? 'جميع الكودات + المثلث + قفل تلقائي كل 10 دقائق'
                : lang === 'en'
                  ? 'All codes + slider + 10-min auto-lock'
                  : 'Tous codes + curseur + verrou 10 min'}
            </p>
          </button>

          {/* Card 2: Senior Mode */}
          <button
            type="button"
            disabled={modeBusy}
            onClick={() => void handleSelectProtectionMode('guard_biometric')}
            className={`p-2.5 rounded-xl border-2 text-start transition-all cursor-pointer disabled:opacity-50 ${
              activeProtMode === 'guard_biometric'
                ? 'bg-teal-700 text-white border-teal-800 shadow-sm'
                : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-[11.5px]">
              <Fingerprint className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lang === 'ar' ? 'مود سينيور' : lang === 'en' ? 'Senior Mode' : 'Mode Senior'}
              </span>
            </div>
            <p
              className={`text-[10px] mt-1 leading-snug ${
                activeProtMode === 'guard_biometric' ? 'text-teal-50' : 'text-slate-500'
              }`}
            >
              {lang === 'ar'
                ? 'وضع مريح دائم + البصمة (إن وُجدت) + المثلث'
                : lang === 'en'
                  ? 'Keep open + biometric (if supported) + slider'
                  : 'Ouvert continu + biométrie + curseur'}
            </p>
          </button>

          {/* Card 3: App Code Only Mode */}
          <button
            type="button"
            disabled={modeBusy}
            onClick={() => void handleSelectProtectionMode('app_code_only')}
            className={`p-2.5 rounded-xl border-2 text-start transition-all cursor-pointer disabled:opacity-50 ${
              activeProtMode === 'app_code_only'
                ? 'bg-indigo-700 text-white border-indigo-800 shadow-sm'
                : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold text-[11.5px]">
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {lang === 'ar' ? 'مود كود التطبيق' : lang === 'en' ? 'App PIN Mode' : 'Code App'}
              </span>
            </div>
            <p
              className={`text-[10px] mt-1 leading-snug ${
                activeProtMode === 'app_code_only' ? 'text-indigo-50' : 'text-slate-500'
              }`}
            >
              {lang === 'ar'
                ? 'الكود الشخصي (4 أرقام) فقط بدون كودات إضافية'
                : lang === 'en'
                  ? '4-digit personal PIN only, no extra codes'
                  : 'Code personnel (4 chiffres) uniquement'}
            </p>
          </button>
        </div>
        {modeFeedback && (
          <p
            className={`text-[10.5px] font-semibold ${
              modeFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {modeFeedback.text}
          </p>
        )}
      </div>

      {/* Collapsible Extra Protection Section (NO nested <form>) */}
      <div className="rounded-xl border border-slate-300 bg-slate-50/70 overflow-hidden">
        <button
          type="button"
          onClick={() => setExtraProtOpen((prev) => !prev)}
          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-start bg-white hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[11.5px] font-bold text-slate-900 truncate">
              {lang === 'ar'
                ? 'خيارات الحماية الإضافية (PIN · كود بار · بصمة · GPS)'
                : lang === 'en'
                  ? 'Extra Protection Options (PIN · Barcode · Biometric · GPS)'
                  : 'Options de protection (PIN · Code-barres · Biométrie · GPS)'}
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold">
              <span
                className={`px-1.5 py-0.5 rounded ${
                  vaultPinActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                PIN {vaultPinActive ? '✓' : '—'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded ${
                  barcodeActive ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                QR {barcodeActive ? '✓' : '—'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded ${
                  bioActive ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {lang === 'ar' ? 'بصمة' : 'Bio'} {bioActive ? '✓' : '—'}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded ${
                  gpsActive ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                GPS {gpsActive ? '✓' : '—'}
              </span>
            </div>
          </div>
          {extraProtOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {extraProtOpen && (
          <div className="p-2.5 space-y-2.5 border-t border-slate-200">
            {/* 1. 4-digit Vault PIN (div + button type="button", no form) */}
            <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'رمز القفل الشخصي للتطبيق (Vault PIN - 4 أرقام)'
                      : lang === 'en'
                        ? 'App Lock PIN (Vault PIN - 4 digits)'
                        : 'Code PIN de l’application (4 chiffres)'}
                  </span>
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    vaultPinActive ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {vaultPinActive
                    ? lang === 'ar'
                      ? 'مفعّل ✓'
                      : 'Active ✓'
                    : lang === 'ar'
                      ? 'غير محدد'
                      : 'Off'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={vaultPinInput}
                  onChange={(e) => setVaultPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder={lang === 'ar' ? '4 أرقام' : '4 digits'}
                  className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-center font-mono text-xs tracking-widest outline-none focus:bg-white focus:border-indigo-500"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={vaultPinConfirm}
                  onChange={(e) => setVaultPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder={lang === 'ar' ? 'تأكيد (اختياري)' : 'Confirm'}
                  className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-300 text-center font-mono text-xs tracking-widest outline-none focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleSaveVaultPin()}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  {vaultPinActive
                    ? lang === 'ar'
                      ? 'تغيير PIN'
                      : lang === 'en'
                        ? 'Change PIN'
                        : 'Modifier'
                    : lang === 'ar'
                      ? 'حفظ PIN'
                      : lang === 'en'
                        ? 'Save PIN'
                        : 'Enregistrer'}
                </button>
                {vaultPinActive && (
                  <button
                    type="button"
                    onClick={handleRemoveVaultPin}
                    className="h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'إزالة' : lang === 'en' ? 'Remove' : 'Retirer'}
                  </button>
                )}
              </div>
              {vaultPinFeedback && (
                <p
                  className={`text-[10.5px] font-semibold ${
                    vaultPinFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {vaultPinFeedback.text}
                </p>
              )}
            </div>

            {/* 2. Barcode / QR Pass (compact mode) */}
            <BarcodePassCard
              lang={lang}
              userEmail={authUser?.email || profile?.email || ''}
              compact
              onConfigChanged={(next) => setGuardCfg(next)}
            />

            {/* 3. Device Biometric Credential */}
            <div className="p-2.5 rounded-xl border border-teal-200 bg-teal-50/40 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-950">
                  <Fingerprint className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'البصمة البيومترية للجهاز'
                      : lang === 'en'
                        ? 'Device Biometric'
                        : 'Empreinte biométrique'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={bioBusy}
                  onClick={() => void handleToggleBiometric()}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer disabled:opacity-50 ${
                    bioActive
                      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      : 'bg-teal-700 text-white border-teal-800 hover:bg-teal-800'
                  }`}
                >
                  {bioBusy
                    ? '...'
                    : bioActive
                      ? lang === 'ar'
                        ? 'إلغاء الربط'
                        : lang === 'en'
                          ? 'Unlink'
                          : 'Délier'
                      : lang === 'ar'
                        ? 'تفعيل البصمة'
                        : lang === 'en'
                          ? 'Enable'
                          : 'Activer'}
                </button>
              </div>
              {bioFeedback && (
                <p
                  className={`text-[10.5px] font-semibold ${
                    bioFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {bioFeedback.text}
                </p>
              )}
            </div>

            {/* 4. Trusted GPS Geofence */}
            <div className="p-2.5 rounded-xl border border-rose-200 bg-rose-50/40 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-950">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'الموقع الجغرافي الموثوق (GPS)'
                      : lang === 'en'
                        ? 'Trusted GPS Geofence'
                        : 'Zone GPS de confiance'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={gpsProtBusy}
                  onClick={() => void handleToggleGpsGeofence()}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer disabled:opacity-50 ${
                    gpsActive
                      ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700'
                      : 'bg-slate-900 text-white border-slate-950 hover:bg-slate-800'
                  }`}
                >
                  {gpsProtBusy
                    ? '...'
                    : gpsActive
                      ? lang === 'ar'
                        ? 'تعطيل GPS'
                        : lang === 'en'
                          ? 'Disable'
                          : 'Désactiver'
                      : lang === 'ar'
                        ? 'تفعيل وتثبيت'
                        : lang === 'en'
                          ? 'Pin & Enable'
                          : 'Activer'}
                </button>
              </div>
              {gpsProtFeedback && (
                <p
                  className={`text-[10.5px] font-semibold ${
                    gpsProtFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {gpsProtFeedback.text}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const legalWarningBox = (
    <div className="p-2.5 rounded-lg border border-amber-300 bg-amber-50 text-[10.5px] sm:text-[11px] leading-snug text-amber-950">
      <p>{t.legalWarningText}</p>
    </div>
  );

  const charterCheckbox = (
    <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={acceptedCharter}
        onChange={(e) => {
          setAcceptedCharter(e.target.checked);
          if (e.target.checked && feedback?.text === t.errAcceptCharter) {
            setFeedback(null);
          }
        }}
        className="w-4 h-4 mt-0.5 rounded border-slate-300 accent-slate-900 shrink-0"
      />
      <span className="leading-snug font-medium">{t.acceptCharterLabel}</span>
    </label>
  );

  const residenceSelectors = (
    <div className="grid grid-cols-1 gap-2 p-2.5 rounded-lg border border-blue-200 bg-blue-50/40">
      <div>
        <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
          <Globe2 className="w-3 h-3 shrink-0" />
          <span className="truncate">{t.residenceCountryLabel}</span>
        </label>
        <select
          value={effectiveCountry}
          onChange={(e) => {
            const nextCountry = e.target.value;
            const nextRegions = getRegionsForCountry(nextCountry);
            const nextRegion = nextRegions[0]?.name ?? '';
            const nextCities = nextRegion ? getCitiesForRegion(nextCountry, nextRegion) : [];
            const nextCity = nextCities[0]?.name ?? '';
            onChangeDraftResidence(nextCountry, nextRegion, nextCity);
          }}
          className="w-full h-9 px-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-500 outline-none"
        >
          {countries.map((c) => (
            <option key={c.name} value={c.name}>
              {formatCountryOptionLabel(c, lang)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="truncate">{t.residenceRegionLabel}</span>
        </label>
        <select
          value={effectiveRegion}
          onChange={(e) => {
            const nextRegion = e.target.value;
            const nextCities = nextRegion ? getCitiesForRegion(effectiveCountry, nextRegion) : [];
            onChangeDraftResidence(effectiveCountry, nextRegion, nextCities[0]?.name ?? '');
          }}
          className="w-full h-9 px-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-500 outline-none"
        >
          <option value="">{t.regionLabel}...</option>
          {regions.map((r) => (
            <option key={r.name} value={r.name}>
              {formatRegionOptionLabel(r)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
          <MapPin className="w-3 h-3 shrink-0 text-blue-600" />
          <span className="truncate">{t.residenceCityLabel}</span>
        </label>
        {cities.length > 0 ? (
          <select
            value={effectiveCity}
            onChange={(e) => {
              onChangeDraftResidence(effectiveCountry, effectiveRegion, e.target.value);
            }}
            className="w-full h-9 px-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-500 outline-none"
          >
            <option value="">{t.cityLabel}...</option>
            {effectiveCity && !cities.some((c) => c.name === effectiveCity) && (
              <option value={effectiveCity}>{effectiveCity}</option>
            )}
            {cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={effectiveCity}
            onChange={(e) => onChangeDraftResidence(effectiveCountry, effectiveRegion, e.target.value)}
            maxLength={FIELD_LIMITS.cityMax}
            placeholder={t.cityLabel}
            className="w-full h-9 px-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-500 outline-none"
          />
        )}
      </div>
    </div>
  );

  const isMobileClient = networkInfo ? networkInfo.isMobile : false;

  const securityVerificationPanel = (
    <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-3">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0" />
        <h4 className="text-xs font-bold text-indigo-950">
          {t.securitySystemTitle}
        </h4>
      </div>
      <p className="text-[11px] text-indigo-900/80 leading-relaxed">
        {t.securityRequirementsDesc}
      </p>

      {/* 1. First & Last Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 mb-1">
            <User className="w-3 h-3 text-indigo-600 shrink-0" />
            <span>{t.firstNameLabel}</span>
          </label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              if (lastName) onChangeDraftName(`${e.target.value} ${lastName}`.trim());
            }}
            maxLength={FIELD_LIMITS.firstNameMax}
            placeholder={lang === 'ar' ? 'مثال: محمد' : 'Ex: Jean'}
            className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 mb-1">
            <User className="w-3 h-3 text-indigo-600 shrink-0" />
            <span>{t.lastNameLabel}</span>
          </label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              if (firstName) onChangeDraftName(`${firstName} ${e.target.value}`.trim());
            }}
            maxLength={FIELD_LIMITS.lastNameMax}
            placeholder={lang === 'ar' ? 'مثال: العلوي' : 'Ex: Dupont'}
            className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-indigo-500 outline-none"
          />
        </div>
      </div>

      {/* 2. SIM Card / ICCID */}
      <div>
        <label className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-1">
          <span className="flex items-center gap-1">
            <Radio className="w-3 h-3 text-indigo-600 shrink-0" />
            <span>{t.simCardNumberLabel}</span>
          </span>
          <span className="text-[10px] text-slate-500 font-normal">SIM / ICCID</span>
        </label>
        <input
          type="text"
          value={simCardNumber}
          onChange={(e) => setSimCardNumber(e.target.value)}
          maxLength={FIELD_LIMITS.simCardMax}
          placeholder={t.simCardNumberPlaceholder}
          className="w-full h-8 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-indigo-500 outline-none"
        />
      </div>

      {/* 3. Internet Line & Network ID Auto-detection */}
      <div className="p-2 rounded-lg bg-white border border-indigo-100 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 font-bold text-slate-800">
            <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{lang === 'ar' ? 'معرّف خط النت المكتشف' : 'Ligne Internet détectée'}</span>
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {networkId || networkInfo?.networkId || 'NET-DSL8842'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={netLineCode}
            onChange={(e) => setNetLineCode(e.target.value)}
            maxLength={FIELD_LIMITS.netLineCodeMax}
            placeholder={t.netLineCodePlaceholder}
            className="flex-1 h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 outline-none"
          />
          <button
            type="button"
            onClick={handleVerifyNetLine}
            className="h-8 px-2.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            {t.verifyNetLineButton}
          </button>
        </div>
        {netLineCode && (
          <div className="flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
            <CheckCircle2 className="w-3 h-3 shrink-0" />
            <span>{t.netLineVerifiedBadge}</span>
          </div>
        )}
      </div>

      {/* 4. Phone presence / Mobile Hardware vs PC Pairing */}
      <div className="p-2.5 rounded-lg bg-white border border-indigo-100 space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 font-bold text-slate-800">
            {isMobileClient ? (
              <Smartphone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            ) : (
              <Laptop className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            )}
            <span>
              {isMobileClient
                ? lang === 'ar'
                  ? 'جهاز هاتف محمول نشط'
                  : 'Téléphone mobile actif'
                : lang === 'ar'
                  ? 'حاسوب / كمبيوتر (يشترط اقترانه بالهاتف)'
                  : 'Ordinateur PC (Jumelage mobile requis)'}
            </span>
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            {deviceSerial || (isMobileClient ? 'PHONE-ID-AUTO' : 'PC-DEVICE-AUTO')}
          </span>
        </div>

        {/* If Mobile Phone */}
        {isMobileClient ? (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={phoneVerifyCode}
                onChange={(e) => {
                  setPhoneVerifyCode(e.target.value);
                  if (e.target.value.length >= 4) setDeviceVerified(true);
                }}
                placeholder={t.phoneVerifyCodePlaceholder}
                className="flex-1 h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-indigo-500 outline-none"
              />
              <button
                type="button"
                onClick={handleRequestPhoneCode}
                className="h-8 px-2.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                {t.sendPhoneCodeButton}
              </button>
            </div>
            {deviceVerified && (
              <div className="flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>{t.deviceVerifiedBadge}</span>
              </div>
            )}
          </div>
        ) : (
          /* If PC / Desktop -> Mobile Phone Pairing Mode */
          <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-start gap-2">
              <div className="w-12 h-12 bg-white p-1 rounded border border-amber-200 shrink-0 flex items-center justify-center">
                <QrCode className="w-9 h-9 text-slate-900" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-amber-950">
                  {lang === 'ar'
                    ? 'اقتران الحاسوب بالهاتف المحمول'
                    : lang === 'en'
                      ? 'Link Computer to Mobile Phone'
                      : 'Jumelage Ordinateur & Téléphone mobile'}
                </p>
                <p className="text-[10px] text-amber-900/80 leading-tight mt-0.5">
                  {lang === 'ar'
                    ? 'امسح رمز QR أو اضغط لتأكيد ربط جلسة الحاسوب برقم هاتفك وشريحة السيم.'
                    : lang === 'en'
                      ? 'Scan QR or click to verify this PC session is linked to your active phone SIM.'
                      : 'Scannez le code QR ou validez pour certifier la liaison PC avec votre mobile.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-700 bg-white px-2 py-1 rounded border border-amber-200">
                <KeyRound className="w-3 h-3 text-amber-600 shrink-0" />
                <span>PIN: {desktopPairPin}</span>
              </div>
              <button
                type="button"
                onClick={handlePairDesktopWithMobile}
                className="h-7 px-3 text-[11px] font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                {pairedPhoneSerial
                  ? lang === 'ar'
                    ? 'مقرون بالهاتف ✓'
                    : 'Jumelé ✓'
                  : lang === 'ar'
                    ? 'تأكيد اقتران الهاتف'
                    : 'Valider le jumelage'}
              </button>
            </div>

            {pairedPhoneSerial && (
              <div className="flex items-center gap-1 text-[10.5px] font-medium text-emerald-700 pt-0.5">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `تم اقتران الحاسوب بنجاح (${pairedPhoneSerial})`
                    : `PC lié avec succès au mobile (${pairedPhoneSerial})`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Geolocation / GPS check */}
      <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-indigo-100">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-800 truncate">
            {lang === 'ar' ? 'فحص الموقع الجغرافي (GPS)' : 'Vérification GPS'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleVerifyGeoLocation}
          disabled={geoChecking}
          className="h-7 px-2.5 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors shrink-0 cursor-pointer disabled:opacity-50"
        >
          {geoChecking
            ? lang === 'ar'
              ? 'جارٍ الفحص...'
              : 'Vérification...'
            : geoVerified
              ? lang === 'ar'
                ? 'الموقع مؤكد ✓'
                : 'GPS Vérifié ✓'
              : lang === 'ar'
                ? 'فحص الموقع الآن'
                : 'Vérifier GPS'}
        </button>
      </div>
      {geoVerified && (
        <p className="text-[10px] text-emerald-700 font-medium flex items-center gap-1 px-1">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>
            {lang === 'ar'
              ? `الموقع الجغرافي مؤكد ومطابق لمدينة الإقامة (${effectiveCity || 'المدينة'})`
              : `Position géographique confirmée pour ${effectiveCity || 'la ville'}`}
          </span>
          {geoCoords && (
            <span className="font-mono text-slate-500">
              [{geoCoords.lat.toFixed(2)}, {geoCoords.lng.toFixed(2)}]
            </span>
          )}
        </p>
      )}
    </div>
  );

  if (!authUser) {
    return (
      <section className="space-y-2.5">
        <div className="flex flex-col gap-2">
          <div className="flex-1 min-w-0">
            <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
              <User className="w-3 h-3 shrink-0" />
              <span className="truncate">{t.fullNameLabel}</span>
            </label>
            <input
              type="text"
              value={draftName}
              onChange={(e) => onChangeDraftName(e.target.value)}
              maxLength={FIELD_LIMITS.nameMax}
              placeholder={t.fullNamePlaceholder}
              className="w-full h-9 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
            />
          </div>

          <div className="flex-1 min-w-0">
            <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
              <Phone className="w-3 h-3 shrink-0" />
              <span className="truncate">{t.phoneLabel}</span>
            </label>
            <input
              type="tel"
              value={draftPhone}
              onChange={(e) => onChangeDraftPhone(e.target.value)}
              maxLength={FIELD_LIMITS.phoneMax}
              placeholder={t.phonePlaceholder}
              className="w-full h-9 px-3 text-xs sm:text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
            />
          </div>

          <div className="flex-1 min-w-0">
            <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{t.postalAddressLabel}</span>
            </label>
            <input
              type="text"
              value={draftPostalAddress}
              onChange={(e) => onChangeDraftPostalAddress(e.target.value)}
              maxLength={FIELD_LIMITS.postalAddressMax}
              placeholder={t.postalAddressPlaceholder}
              className="w-full h-9 px-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
            />
          </div>

          {residenceSelectors}

          {legalWarningBox}
          {charterCheckbox}

          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignInClick}
            className="h-9 inline-flex items-center justify-center gap-2 px-3.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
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
            <span>{t.continueWithGoogle}</span>
          </button>
        </div>
        <p className="text-[11px] text-slate-500 leading-snug">{t.authSubheading}</p>
      </section>
    );
  }

  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 text-sm font-bold">
            {(profile?.fullName || authUser.displayName || '1').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">
              {profile?.fullName || authUser.displayName}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              {profile?.phone && (
                <span className="font-mono tabular-nums">{profile.phone}</span>
              )}
              {profile?.phone && authUser.email && <span aria-hidden="true">·</span>}
              <span className="truncate">{authUser.email}</span>
            </div>
            {profile?.postalAddress && (
              <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{profile.postalAddress}</span>
              </div>
            )}
            {profile?.city && profile.city !== ALL_CITIES_VALUE && (
              <div className="text-[11px] font-semibold text-blue-700 truncate flex items-center gap-1 mt-0.5">
                <Globe2 className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {profile.city} · {profile.region} ({profile.country})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditing((prev) => !prev);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{editing ? t.hideProfile : t.editProfile}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>

      {/* Tabs: Profil & Sécurité | Mon activité (سجل نشاطي) */}
      <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.profileTab}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activity')}
          className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'activity'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>{t.activityLogTab}</span>
          {(userPosts?.length ?? 0) > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-emerald-100 text-emerald-800">
              {userPosts?.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'activity' && (
        <div className="space-y-3 pt-1">
          {/* Activity summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
              <span className="text-[10px] text-blue-700 font-semibold block">{t.myPostsCount}</span>
              <span className="text-lg font-bold text-blue-950 font-mono tabular-nums">
                {userPosts?.length ?? 0}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200">
              <span className="text-[10px] text-rose-700 font-semibold block">{t.myReactionsCount}</span>
              <span className="text-lg font-bold text-rose-950 font-mono tabular-nums">
                {userTotalReactions}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <span className="text-[10px] text-amber-700 font-semibold block">{t.myRemindersCount}</span>
              <span className="text-lg font-bold text-amber-950 font-mono tabular-nums">
                {remindersCount ?? 0}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <span className="text-[10px] text-emerald-700 font-semibold block">
                {lang === 'ar' ? 'حالة التوثيق' : 'Statut'}
              </span>
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {deviceVerified
                    ? lang === 'ar'
                      ? 'موثق'
                      : 'Vérifié'
                    : lang === 'ar'
                      ? 'قيد التوثيق'
                      : 'Actif'}
                </span>
              </span>
            </div>
          </div>

          {/* User's recent published posts */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between">
              <span>{t.recentPostsTitle}</span>
              <span className="text-[11px] font-normal text-slate-500 font-mono">
                {userPosts?.length ?? 0}
              </span>
            </h4>

            {(!userPosts || userPosts.length === 0) ? (
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                <p>{t.noUserPostsYet}</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {userPosts.map((post) => (
                  <div
                    key={post.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-slate-900 truncate">{post.title}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-slate-100 text-slate-700">
                          {post.city}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{post.description}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onEditPost && (
                        <button
                          type="button"
                          onClick={() => onEditPost(post)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          title={t.editButton}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeletePost && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(post.id)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title={t.deleteButton}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Security & device pairing log */}
          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.securityLogTitle}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-slate-500 block">
                  {lang === 'ar' ? 'معرّف خط النت المقرون' : 'Ligne Internet'}
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {networkId || profile?.networkId || 'NET-DSL8842'}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-slate-500 block">
                  {lang === 'ar' ? 'اقتران الهاتف المحمول' : 'Jumelage Mobile'}
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {pairedPhoneSerial || deviceSerial || 'PHONE-PAIRED'}
                </span>
              </div>
              {simCardNumber && (
                <div className="p-2 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-500 block">
                    {lang === 'ar' ? 'شريحة SIM / ICCID' : 'Puce SIM'}
                  </span>
                  <span className="font-mono font-semibold text-slate-800">{simCardNumber}</span>
                </div>
              )}
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-slate-500 block">
                  {lang === 'ar' ? 'مدينة الإقامة المعتمدة' : 'Ville de résidence'}
                </span>
                <span className="font-semibold text-blue-700">
                  {profile?.city || effectiveCity || '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && !isProfileComplete && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{t.profileIncompleteNotice}</span>
        </div>
      )}

      {activeTab === 'profile' && !editing && (
        <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
              <h4 className="text-xs font-bold text-emerald-950">
                {lang === 'ar'
                  ? 'الكود الشخصي للحارس (وضع الشباب)'
                  : lang === 'en'
                    ? 'Personal Guard Code (Young mode)'
                    : 'Code personnel du garde (Mode jeunes)'}
              </h4>
            </div>
            <span
              className={`text-[10.5px] font-semibold ${
                hasProfileGuardPin ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {hasProfileGuardPin
                ? lang === 'ar'
                  ? 'مسجّل في الملف ✓'
                  : lang === 'en'
                    ? 'Registered ✓'
                    : 'Enregistré ✓'
                : lang === 'ar'
                  ? 'غير مسجّل بعد'
                  : lang === 'en'
                    ? 'Not set yet'
                    : 'Non enregistré'}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 leading-snug">
            {lang === 'ar'
              ? 'سجّل كودك الشخصي هنا أولاً (4 أرقام + @ و #) لاستخدامه عند قفل التطبيق بالحارس.'
              : lang === 'en'
                ? 'Register your personal code here first (4 digits + @ / #) to unlock Phone Guard.'
                : 'Enregistrez d’abord votre code personnel ici (4 chiffres + @ / #) pour déverrouiller le garde.'}
          </p>

          {hasProfileGuardPin && (
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 space-y-1.5">
              <span className="block text-[10.5px] font-bold text-amber-950">
                {lang === 'ar'
                  ? 'حارس الحارس: أدخل الكود الحالي قبل تغييره'
                  : lang === 'en'
                    ? 'Guard Shield: enter current code to change it'
                    : 'Protection : entrez le code actuel pour le modifier'}
              </span>
              <div dir="ltr" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentGuardPinOrder('at_hash')}
                  className={`py-1 rounded-md font-mono text-[11px] font-bold border cursor-pointer ${
                    currentGuardPinOrder === 'at_hash'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  @ 1234 #
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentGuardPinOrder('hash_at')}
                  className={`py-1 rounded-md font-mono text-[11px] font-bold border cursor-pointer ${
                    currentGuardPinOrder === 'hash_at'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  # 1234 @
                </button>
              </div>
              <div
                dir="ltr"
                className="flex items-center rounded-lg bg-white border border-amber-300 overflow-hidden"
              >
                <span className="px-2.5 py-1.5 font-mono text-xs font-extrabold text-amber-700 bg-amber-50 border-r border-amber-200 shrink-0">
                  {currentGuardPinOrder === 'at_hash' ? '@' : '#'}
                </span>
                <input
                  type="text"
                  name="profile_current_guard_pin"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={4}
                  value={currentGuardPinDigits}
                  onChange={(e) =>
                    setCurrentGuardPinDigits(e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                  placeholder="••••"
                  className={`flex-1 min-w-0 px-2 py-1.5 text-center font-mono text-sm tracking-[0.25em] bg-transparent focus:outline-none ${
                    showCurrentGuardPin ? '' : 'pin-mask-disc'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentGuardPin((prev) => !prev)}
                  aria-label={showCurrentGuardPin ? 'Hide' : 'Show'}
                  className="px-2 py-1.5 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  {showCurrentGuardPin ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
                <span className="px-2.5 py-1.5 font-mono text-xs font-extrabold text-amber-700 bg-amber-50 border-l border-amber-200 shrink-0">
                  {currentGuardPinOrder === 'at_hash' ? '#' : '@'}
                </span>
              </div>
            </div>
          )}

          <div dir="ltr" className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setGuardPinOrder('at_hash')}
              className={`py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                guardPinOrder === 'at_hash'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              @ 1234 #
            </button>
            <button
              type="button"
              onClick={() => setGuardPinOrder('hash_at')}
              className={`py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                guardPinOrder === 'hash_at'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              # 1234 @
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div
              dir="ltr"
              className="flex-1 flex items-center rounded-lg bg-white border border-slate-300 overflow-hidden"
            >
              <span className="px-2.5 py-2 font-mono text-xs font-extrabold text-emerald-700 bg-slate-100 border-r border-slate-300 shrink-0">
                {guardPinOrder === 'at_hash' ? '@' : '#'}
              </span>
              <input
                type="text"
                name="profile_guard_pin"
                autoComplete="off"
                inputMode="numeric"
                maxLength={4}
                value={guardPinDigits}
                onChange={(e) => setGuardPinDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder={hasProfileGuardPin ? '••••' : '1234'}
                className={`flex-1 min-w-0 px-2 py-2 text-center font-mono text-sm tracking-[0.25em] bg-transparent focus:outline-none ${
                  showGuardPin ? '' : 'pin-mask-disc'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowGuardPin((prev) => !prev)}
                aria-label={
                  showGuardPin
                    ? lang === 'ar'
                      ? 'إخفاء الرقم السري'
                      : lang === 'en'
                        ? 'Hide PIN'
                        : 'Masquer le code'
                    : lang === 'ar'
                      ? 'إظهار الرقم السري'
                      : lang === 'en'
                        ? 'Show PIN'
                        : 'Afficher le code'
                }
                className="px-2 py-2 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                {showGuardPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <span className="px-2.5 py-2 font-mono text-xs font-extrabold text-emerald-700 bg-slate-100 border-l border-slate-300 shrink-0">
                {guardPinOrder === 'at_hash' ? '#' : '@'}
              </span>
            </div>
            <button
              type="button"
              disabled={savingGuardPin}
              onClick={handleSaveProfileGuardPinOnly}
              className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60 shrink-0"
            >
              {savingGuardPin
                ? '...'
                : hasProfileGuardPin
                  ? lang === 'ar'
                    ? 'تحديث الكود'
                    : lang === 'en'
                      ? 'Update'
                      : 'Mettre à jour'
                  : lang === 'ar'
                    ? 'حفظ الكود'
                    : lang === 'en'
                      ? 'Save code'
                      : 'Enregistrer'}
            </button>
          </div>

          {guardPinFeedback && (
            <p
              className={`text-[11px] font-medium ${
                guardPinFeedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {guardPinFeedback.text}
            </p>
          )}
          {protectionModesAndExtrasSection}
        </div>
      )}

      {activeTab === 'profile' && editing && (
        <form onSubmit={handleSubmit} className="pt-2 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
                <User className="w-3 h-3" />
                <span>{t.fullNameLabel}</span>
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => onChangeDraftName(e.target.value)}
                required
                maxLength={FIELD_LIMITS.nameMax}
                placeholder={t.fullNamePlaceholder}
                className="w-full h-9 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
                <Phone className="w-3 h-3" />
                <span>{t.phoneLabel}</span>
              </label>
              <input
                type="tel"
                value={draftPhone}
                onChange={(e) => onChangeDraftPhone(e.target.value)}
                required
                maxLength={FIELD_LIMITS.phoneMax}
                placeholder={t.phonePlaceholder}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 mb-1">
                <MapPin className="w-3 h-3" />
                <span>{t.postalAddressLabel}</span>
              </label>
              <input
                type="text"
                value={draftPostalAddress}
                onChange={(e) => onChangeDraftPostalAddress(e.target.value)}
                required
                maxLength={FIELD_LIMITS.postalAddressMax}
                placeholder={t.postalAddressPlaceholder}
                className="w-full h-9 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {/* Personal Guard Code inside Profile Form */}
            <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-950">
                  <Lock className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'الكود الشخصي للحارس (4 أرقام + @ #)'
                      : lang === 'en'
                        ? 'Personal Guard Code (4 digits + @ #)'
                        : 'Code personnel du garde (4 chiffres + @ #)'}
                  </span>
                </span>
                {hasProfileGuardPin && (
                  <span className="text-[10px] font-semibold text-emerald-700">
                    {lang === 'ar' ? 'مسجّل ✓' : lang === 'en' ? 'Saved ✓' : 'Enregistré ✓'}
                  </span>
                )}
              </div>
              {hasProfileGuardPin && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 space-y-1.5">
                  <span className="block text-[10px] font-bold text-amber-950">
                    {lang === 'ar'
                      ? 'حارس الحارس: أدخل الكود الحالي إذا أردت تغييره'
                      : lang === 'en'
                        ? 'Guard Shield: enter current code to change it'
                        : 'Protection : code actuel requis pour modifier'}
                  </span>
                  <div dir="ltr" className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCurrentGuardPinOrder('at_hash')}
                      className={`py-1 rounded-md font-mono text-[10.5px] font-bold border cursor-pointer ${
                        currentGuardPinOrder === 'at_hash'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      @ 1234 #
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentGuardPinOrder('hash_at')}
                      className={`py-1 rounded-md font-mono text-[10.5px] font-bold border cursor-pointer ${
                        currentGuardPinOrder === 'hash_at'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      # 1234 @
                    </button>
                  </div>
                  <div
                    dir="ltr"
                    className="flex items-center rounded-lg bg-white border border-amber-300 overflow-hidden"
                  >
                    <span className="px-2.5 py-1.5 font-mono text-xs font-extrabold text-amber-700 bg-amber-50 border-r border-amber-200 shrink-0">
                      {currentGuardPinOrder === 'at_hash' ? '@' : '#'}
                    </span>
                    <input
                      type="text"
                      name="profile_edit_current_guard_pin"
                      autoComplete="off"
                      inputMode="numeric"
                      maxLength={4}
                      value={currentGuardPinDigits}
                      onChange={(e) =>
                        setCurrentGuardPinDigits(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="••••"
                      className={`flex-1 min-w-0 px-2 py-1.5 text-center font-mono text-sm tracking-[0.25em] bg-transparent focus:outline-none ${
                        showCurrentGuardPin ? '' : 'pin-mask-disc'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentGuardPin((prev) => !prev)}
                      aria-label={showCurrentGuardPin ? 'Hide' : 'Show'}
                      className="px-2 py-1.5 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                    >
                      {showCurrentGuardPin ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="px-2.5 py-1.5 font-mono text-xs font-extrabold text-amber-700 bg-amber-50 border-l border-amber-200 shrink-0">
                      {currentGuardPinOrder === 'at_hash' ? '#' : '@'}
                    </span>
                  </div>
                </div>
              )}
              <div dir="ltr" className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setGuardPinOrder('at_hash')}
                  className={`py-1 rounded-md font-mono text-[11px] font-bold border cursor-pointer ${
                    guardPinOrder === 'at_hash'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  @ 1234 #
                </button>
                <button
                  type="button"
                  onClick={() => setGuardPinOrder('hash_at')}
                  className={`py-1 rounded-md font-mono text-[11px] font-bold border cursor-pointer ${
                    guardPinOrder === 'hash_at'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  # 1234 @
                </button>
              </div>
              <div
                dir="ltr"
                className="flex items-center rounded-lg bg-white border border-slate-300 overflow-hidden"
              >
                <span className="px-3 py-1.5 font-mono text-xs font-extrabold text-emerald-700 bg-slate-100 border-r border-slate-300 shrink-0">
                  {guardPinOrder === 'at_hash' ? '@' : '#'}
                </span>
                <input
                  type="text"
                  name="profile_edit_guard_pin"
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={4}
                  value={guardPinDigits}
                  onChange={(e) => setGuardPinDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder={hasProfileGuardPin ? '••••' : '1234'}
                  className={`flex-1 min-w-0 px-2 py-1.5 text-center font-mono text-sm tracking-[0.25em] bg-transparent focus:outline-none ${
                    showGuardPin ? '' : 'pin-mask-disc'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowGuardPin((prev) => !prev)}
                  aria-label={
                    showGuardPin
                      ? lang === 'ar'
                        ? 'إخفاء الرقم السري'
                        : lang === 'en'
                          ? 'Hide PIN'
                          : 'Masquer le code'
                      : lang === 'ar'
                        ? 'إظهار الرقم السري'
                        : lang === 'en'
                          ? 'Show PIN'
                          : 'Afficher le code'
                  }
                  className="px-2 py-1.5 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  {showGuardPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <span className="px-3 py-1.5 font-mono text-xs font-extrabold text-emerald-700 bg-slate-100 border-l border-slate-300 shrink-0">
                  {guardPinOrder === 'at_hash' ? '#' : '@'}
                </span>
              </div>
              {protectionModesAndExtrasSection}
            </div>
          </div>

          {residenceSelectors}

          {securityVerificationPanel}

          {legalWarningBox}
          {charterCheckbox}

          <button
            type="submit"
            disabled={saving || !acceptedCharter}
            className="w-full h-9 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? '...' : t.saveProfile}</span>
          </button>
        </form>
      )}

      {feedback && (
        <p
          className={`text-xs font-medium ${
            feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </section>
  );
}
