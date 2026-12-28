import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  Film,
  FolderOpen,
  Hash,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Square,
  Tag,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  generateContactCode,
  parseContactChannels,
  serializeContactChannels,
  type ContactChannel,
} from '../utils/contactRelay';
import {
  ALL_CITIES_VALUE,
  ALL_NEIGHBORHOODS_VALUE,
  ALL_REGIONS_VALUE,
  FIELD_LIMITS,
  OPTIONAL_PHONE_REGEX,
  CIVIL_POST_DOMAINS,
  POST_DOMAIN_OPTIONS,
  PRO_POST_DOMAINS,
  REGISTRY_GLOBAL_REGEX,
  SIRET_FRANCE_REGEX,
  normalizeSiret,
  type CategoryDefinition,
  type EntryMode,
  type HealthSubRole,
  type Language,
  type LocalPost,
  type LocationSelection,
  type PostCategoryId,
  type PostDomain,
  type PostDraftPayload,
  type UserProfileData,
  type VerifiedRoles,
} from '../types';
import { getNeighborhoodsForCity } from '../data/locations';
import { fetchNeighborhoodsForCityLive } from '../data/geoService';
import { CategoryIcon } from './CategoryIcon';
import {
  isAllowedRealVideoUrl,
  isBlockedSocialVideoUrl,
  parseReelMedia,
} from '../utils/reelMedia';
import {
  MAX_VIDEO_DURATION_SECONDS,
  pickSupportedRecorderMimeType,
  prepareShortLocalVideo,
  uploadShortLocalVideo,
} from '../utils/videoCompressor';
import type { Translations } from '../data/i18n';

interface PostComposerProps {
  t: Translations;
  lang: Language;
  entryMode: EntryMode;
  location: LocationSelection;
  postCategories: CategoryDefinition[];
  defaultCategory: PostCategoryId;
  hasSelectedCategory: boolean;
  isSignedIn: boolean;
  isProfileComplete: boolean;
  isOfficialAdmin: boolean;
  verifiedRoles: VerifiedRoles;
  officialAgencyDefault: string;
  profile: UserProfileData | null;
  authorUid: string | null;
  editingPost: LocalPost | null;
  civilPostsUsedToday?: number;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onCancelEdit: () => void;
  onSubmit: (payload: PostDraftPayload, editingId?: string) => Promise<void>;
  onOpenAccount: () => void;
  canPublishHere?: boolean;
  isRegionAdminForTarget?: boolean;
  residentCity?: string;
  onSwitchToResidentCity?: () => void;
}

const ADMIN_TAG_PRESETS: Record<Language, string[]> = {
  fr: [
    'Mairie',
    'Préfecture',
    'Police municipale',
    'Hôpital / Santé',
    'Écoles',
    'CAF',
    'Services techniques',
  ],
  ar: [
    'البلدية',
    'الولاية / العمالة',
    'الشرطة البلدية',
    'المستشفى / الصحة',
    'المدارس',
    'الضمان الاجتماعي',
    'المصلحة التقنية',
  ],
  en: [
    'City Hall',
    'Prefecture',
    'Municipal Police',
    'Hospital / Health',
    'Schools',
    'Social Services',
    'Public Works',
  ],
};

type ComposerDrawer = 'none' | 'location' | 'tagAdmin' | 'reel' | 'extras';

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('INVALID_TYPE');
  }

  const bitmapUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('READ_FAIL'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('LOAD_FAIL'));
    el.src = bitmapUrl;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('CANVAS_FAIL');

  const attempts: { maxDim: number; quality: number }[] = [
    { maxDim: 760, quality: 0.72 },
    { maxDim: 640, quality: 0.62 },
    { maxDim: 520, quality: 0.55 },
    { maxDim: 420, quality: 0.5 },
  ];

  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= FIELD_LIMITS.imageUrlMax - 1000) {
      return dataUrl;
    }
  }

  throw new Error('TOO_LARGE');
}

export function PostComposer({
  t,
  lang,
  entryMode,
  location,
  postCategories,
  defaultCategory,
  hasSelectedCategory,
  isSignedIn,
  isProfileComplete,
  isOfficialAdmin,
  verifiedRoles,
  officialAgencyDefault,
  profile,
  authorUid,
  editingPost,
  civilPostsUsedToday = 0,
  isOpen,
  onToggleOpen,
  onCancelEdit,
  onSubmit,
  onOpenAccount,
  canPublishHere = true,
  isRegionAdminForTarget = false,
  residentCity = '',
  onSwitchToResidentCity,
}: PostComposerProps) {
  const [category, setCategory] = useState<PostCategoryId>(defaultCategory);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>(
    location.neighborhood === ALL_NEIGHBORHOODS_VALUE ? '' : location.neighborhood
  );
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState(location.postalCode ?? '');
  const [priceOrPromo, setPriceOrPromo] = useState('');
  const [siret, setSiret] = useState('');
  const [officialAgency, setOfficialAgency] = useState(officialAgencyDefault);
  const [healthSubRole, setHealthSubRole] = useState<HealthSubRole>(
    verifiedRoles.pharmacy ? 'pharmacy' : 'doctor'
  );
  const [taggedEntity, setTaggedEntity] = useState('');
  const [postDomain, setPostDomain] = useState<PostDomain | ''>('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoAuthenticConfirmed, setVideoAuthenticConfirmed] = useState(false);
  const [videoUploadBusy, setVideoUploadBusy] = useState(false);
  const [videoSizeLabel, setVideoSizeLabel] = useState('');
  const [videoPickerOpen, setVideoPickerOpen] = useState(false);
  const [showVideoUrlInput, setShowVideoUrlInput] = useState(false);
  const [cameraRecording, setCameraRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [sharePhone, setSharePhone] = useState(true);
  const [allowWhatsapp, setAllowWhatsapp] = useState(false);
  const [allowSms, setAllowSms] = useState(false);
  const [allowEmail, setAllowEmail] = useState(false);
  const [allowRelay, setAllowRelay] = useState(true);
  const [contactEmailInput, setContactEmailInput] = useState('');
  const [contactCode, setContactCode] = useState(() => generateContactCode());
  const [acceptedCharter, setAcceptedCharter] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<ComposerDrawer>('none');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraVideoInputRef = useRef<HTMLInputElement | null>(null);
  const liveCameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordChunksRef = useRef<BlobPart[]>([]);
  const recordCancelledRef = useRef(false);

  useEffect(() => {
    if (editingPost) {
      setCategory(editingPost.category);
      setTitle(editingPost.title);
      setDescription(editingPost.description);
      setSourceLabel(editingPost.sourceLabel);
      setSelectedNeighborhood(editingPost.neighborhood);
      setAddress(editingPost.address);
      setPriceOrPromo(editingPost.priceOrPromo);
      setSiret(editingPost.siret ?? '');
      setOfficialAgency(editingPost.officialAgency || officialAgencyDefault);
      setTaggedEntity(editingPost.taggedEntity ?? '');
      setPostDomain((editingPost.postDomain as PostDomain) || '');
      setImageUrl(editingPost.imageUrl ?? '');
      setVideoUrl(editingPost.videoUrl ?? '');
      setVideoAuthenticConfirmed(Boolean(editingPost.videoUrl?.trim()));
      const parsedChannels = parseContactChannels(editingPost);
      setSharePhone(parsedChannels.has('phone'));
      setAllowWhatsapp(parsedChannels.has('whatsapp'));
      setAllowSms(parsedChannels.has('sms'));
      setAllowEmail(parsedChannels.has('email'));
      setAllowRelay(parsedChannels.has('relay'));
      setContactEmailInput(editingPost.contactEmail ?? profile?.email ?? '');
      setContactCode(editingPost.contactCode || generateContactCode(editingPost.id));
      setAcceptedCharter(false);
      setActiveDrawer(editingPost.category === 'reels' ? 'reel' : 'none');
      setError('');
    } else {
      setCategory(defaultCategory);
      setOfficialAgency(officialAgencyDefault);
      setContactEmailInput((prev) => prev || profile?.email || '');
      if (defaultCategory === 'reels') {
        setActiveDrawer('reel');
      }
      setError('');
    }
  }, [editingPost, defaultCategory, officialAgencyDefault, profile?.email]);

  useEffect(() => {
    if (editingPost) return;
    setSelectedNeighborhood(
      location.neighborhood === ALL_NEIGHBORHOODS_VALUE ? '' : location.neighborhood
    );
    if (location.street && !address) {
      setAddress(location.street);
    }
    if (location.postalCode && !postalCode) {
      setPostalCode(location.postalCode);
    }
  }, [editingPost, location.neighborhood, location.street, location.postalCode]);

  const stopCameraResources = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((tr) => tr.stop());
      cameraStreamRef.current = null;
    }
    if (liveCameraVideoRef.current) {
      liveCameraVideoRef.current.srcObject = null;
    }
    mediaRecorderRef.current = null;
    setCameraRecording(false);
  };

  useEffect(() => {
    return () => {
      stopCameraResources();
    };
  }, []);

  const effectiveCountry = editingPost?.country ?? location.country;
  const effectiveRegion =
    editingPost?.region ??
    (location.region && location.region !== ALL_REGIONS_VALUE
      ? location.region
      : location.country);
  const effectiveCity =
    editingPost?.city ??
    (location.city && location.city !== ALL_CITIES_VALUE
      ? location.city
      : location.country);
  const [neighborhoodChoices, setNeighborhoodChoices] = useState<string[]>(() =>
    getNeighborhoodsForCity(effectiveCountry, effectiveRegion, effectiveCity)
  );

  useEffect(() => {
    let active = true;
    setNeighborhoodChoices(getNeighborhoodsForCity(effectiveCountry, effectiveRegion, effectiveCity));
    fetchNeighborhoodsForCityLive(effectiveCountry, effectiveRegion, effectiveCity).then((list) => {
      if (active) setNeighborhoodChoices(list);
    });
    return () => {
      active = false;
    };
  }, [effectiveCountry, effectiveRegion, effectiveCity]);

  const isFrance = effectiveCountry === 'France';
  const isAdminPost = category === 'admin';
  const isSchoolPost = category === 'schools';
  const isHealthPost = category === 'health';
  const isDoctorPost = category === 'doctor';
  const isRestrictedCategory = isAdminPost || isSchoolPost || isHealthPost || isDoctorPost;
  // Civile can post citizen announcements with a #hashtag underneath,
  // NEVER in the name of Mairie / School / Pharmacy / Doctor.
  // Pro mode requires a valid SIRET (14 digits in France) for ALL Pro posts.
  const isCivilHashtagPost = entryMode === 'civil' && isRestrictedCategory;
  const isOfficialProPost = entryMode === 'pro' && isRestrictedCategory;
  const requireSiret = entryMode === 'pro';
  const canPublishHealth = verifiedRoles.pharmacy || verifiedRoles.doctor;
  const canPublishVerifiedAdmin = verifiedRoles.mairie || isOfficialAdmin;
  const isAuthorizedForCategory = !isOfficialProPost
    ? true
    : isAdminPost
      ? canPublishVerifiedAdmin
      : isHealthPost
        ? true
        : isSchoolPost
          ? verifiedRoles.school
          : isDoctorPost
            ? verifiedRoles.doctor
            : true;
  const effectiveHealthRole: HealthSubRole = healthSubRole;
  const isProAdminCode = requireSiret && isRestrictedCategory;
  const normalizedSiret = isProAdminCode
    ? siret.trim().replace(/\s+/g, '')
    : normalizeSiret(siret, effectiveCountry);
  const isSiretValid = isProAdminCode || isFrance
    ? SIRET_FRANCE_REGEX.test(normalizedSiret)
    : REGISTRY_GLOBAL_REGEX.test(normalizedSiret);

  const defaultHashtagForCategory =
    postCategories.find((cat) => cat.id === category)?.label[lang] ?? '';
  const promptText =
    isCivilHashtagPost && (isHealthPost || isDoctorPost)
      ? t.civilHashtagPlaceholder
      : t.composerPlaceholderFacebook.replace('{city}', effectiveCity);
  const avatarInitial = (profile?.fullName || '1').trim().slice(0, 1).toUpperCase();
  const displayNeighborhood = selectedNeighborhood.trim() || t.allNeighborhoods;

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setSourceLabel('');
    setAddress('');
    setPostalCode(location.postalCode ?? '');
    setPriceOrPromo('');
    setSiret('');
    setOfficialAgency(officialAgencyDefault);
    setTaggedEntity('');
    setPostDomain('');
    setImageUrl('');
    setVideoUrl('');
    setVideoAuthenticConfirmed(false);
    setVideoSizeLabel('');
    setVideoPickerOpen(false);
    setShowVideoUrlInput(false);
    stopCameraResources();
    setSharePhone(true);
    setAllowWhatsapp(false);
    setAllowSms(false);
    setAllowEmail(false);
    setAllowRelay(true);
    setContactEmailInput(profile?.email ?? '');
    setContactCode(generateContactCode());
    setAcceptedCharter(false);
    setActiveDrawer('none');
    setError('');
  };

  const toggleDrawer = (target: ComposerDrawer) => {
    setActiveDrawer((prev) => (prev === target ? 'none' : target));
  };

  const handleOpenWithDrawer = (target: ComposerDrawer | 'photo') => {
    onToggleOpen(true);
    if (target === 'photo') {
      setActiveDrawer('none');
      window.setTimeout(() => fileInputRef.current?.click(), 80);
    } else {
      setActiveDrawer(target);
    }
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'INVALID_TYPE') {
        setError(t.errPhotoInvalid);
      } else if (msg === 'TOO_LARGE') {
        setError(t.errPhotoTooLarge);
      } else {
        setError(t.errGeneric);
      }
    }
  };

  const uploadPreparedVideoBlob = async (blob: Blob, ext: string, wasCompressed: boolean) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError(t.signInToPublish);
      return;
    }
    const idToken = await currentUser.getIdToken();
    const uploaded = await uploadShortLocalVideo(blob, ext, idToken);
    setVideoUrl(uploaded.url);
    setVideoAuthenticConfirmed(true);
    const mb = (uploaded.sizeBytes / (1024 * 1024)).toFixed(1);
    setVideoSizeLabel(
      wasCompressed
        ? `${mb} MB (${lang === 'ar' ? 'مضغوط' : lang === 'en' ? 'compressed' : 'compressé'})`
        : `${mb} MB`
    );
  };

  const handlePickVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSignedIn || !auth.currentUser) {
      setError(t.signInToPublish);
      return;
    }
    setError('');
    setVideoUploadBusy(true);
    try {
      const prepared = await prepareShortLocalVideo(file);
      await uploadPreparedVideoBlob(prepared.blob, prepared.ext, prepared.wasCompressed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'TOO_LONG') {
        setError(
          lang === 'ar'
            ? `الحد الأقصى للفيديو هو ${MAX_VIDEO_DURATION_SECONDS} ثانية للحفاظ على سرعة التطبيق.`
            : lang === 'en'
              ? `Maximum video length is ${MAX_VIDEO_DURATION_SECONDS} seconds to keep the app fast.`
              : `Durée maximale : ${MAX_VIDEO_DURATION_SECONDS} secondes pour garder l’application rapide.`
        );
      } else if (msg === 'TOO_LARGE') {
        setError(
          lang === 'ar'
            ? 'حجم الفيديو كبير جداً. اختر مقطعاً أقصر أو بدقة أقل (الحد 10 ميغابايت بعد الضغط).'
            : lang === 'en'
              ? 'Video file is too large (max 10 MB after compression).'
              : 'Vidéo trop lourde (max 10 Mo après compression).'
        );
      } else if (msg === 'INVALID_TYPE' || msg === 'INVALID_VIDEO') {
        setError(
          lang === 'ar'
            ? 'يرجى اختيار ملف فيديو صالح (.mp4 أو .webm أو .mov).'
            : lang === 'en'
              ? 'Please select a valid video file (.mp4, .webm, or .mov).'
              : 'Veuillez choisir un fichier vidéo valide (.mp4, .webm ou .mov).'
        );
      } else {
        setError(msg || t.errGeneric);
      }
    } finally {
      setVideoUploadBusy(false);
    }
  };

  const handleStartCameraRecord = async () => {
    if (!isSignedIn || !auth.currentUser) {
      setError(t.signInToPublish);
      return;
    }
    const isMobileDevice =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobileDevice) {
      cameraVideoInputRef.current?.click();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      cameraVideoInputRef.current?.click();
      return;
    }

    setError('');
    recordCancelledRef.current = false;
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 720 }, height: { ideal: 1280 } },
          audio: true,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
      }

      cameraStreamRef.current = stream;
      setCameraRecording(true);
      setRecordSeconds(0);

      window.setTimeout(() => {
        if (liveCameraVideoRef.current) {
          liveCameraVideoRef.current.srcObject = stream;
          void liveCameraVideoRef.current.play().catch(() => {});
        }
      }, 40);

      const { mimeType, ext } = pickSupportedRecorderMimeType();
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 550_000,
        audioBitsPerSecond: 64_000,
      });

      recordChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = recordCancelledRef.current;
        const chunks = [...recordChunksRef.current];
        stopCameraResources();
        if (wasCancelled || chunks.length === 0) return;

        const outBlob = new Blob(chunks, {
          type: mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm'),
        });
        setVideoUploadBusy(true);
        try {
          await uploadPreparedVideoBlob(outBlob, ext, true);
        } catch (err) {
          setError(err instanceof Error ? err.message : t.errGeneric);
        } finally {
          setVideoUploadBusy(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(300);

      const startedAt = Date.now();
      recordTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordSeconds(Math.min(MAX_VIDEO_DURATION_SECONDS, elapsed));
        if (elapsed >= MAX_VIDEO_DURATION_SECONDS) {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        }
      }, 250);
    } catch {
      stopCameraResources();
      setError(
        lang === 'ar'
          ? 'تعذر فتح الكاميرا. يمكنك اختيار فيديو قصير من جهازك بدلاً من ذلك.'
          : lang === 'en'
            ? 'Could not access camera. You can upload a short video from your device instead.'
            : 'Impossible d’accéder à la caméra. Vous pouvez choisir une courte vidéo depuis votre appareil.'
      );
    }
  };

  const handleStopCameraRecord = (cancel = false) => {
    recordCancelledRef.current = cancel;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopCameraResources();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isSignedIn || !authorUid) {
      setError(t.signInToPublish);
      return;
    }
    if (!isProfileComplete || !profile) {
      setError(t.completeProfileToPublish);
      return;
    }
    if (!canPublishHere) {
      setError(
        location.city === ALL_CITIES_VALUE
          ? t.publishSelectCityBody.replace('{residence}', residentCity || effectiveCity)
          : t.publishResidentOnlyBody
              .replace('{city}', effectiveCity)
              .replace('{region}', effectiveRegion)
              .replace('{residence}', residentCity || '—')
      );
      return;
    }
    if (!editingPost && !hasSelectedCategory) {
      setError(t.pickCategoryFirstTitle);
      return;
    }

    const trimmedDesc = description.trim();
    const rawTitle = title.trim();
    const derivedTitle =
      rawTitle.length >= FIELD_LIMITS.titleMin
        ? rawTitle
        : trimmedDesc.split(/\n/)[0].trim().slice(0, 80);

    const needsPhoneNumber = sharePhone || allowWhatsapp || allowSms;
    const contactPhone = needsPhoneNumber ? profile.phone.trim() : '';
    const trimmedContactEmail = allowEmail ? contactEmailInput.trim() : '';

    if (trimmedDesc.length < FIELD_LIMITS.descriptionMin) {
      setError(t.errDescShort);
      return;
    }
    if (derivedTitle.length < FIELD_LIMITS.titleMin) {
      setError(t.errTitleShort);
      return;
    }
    if (needsPhoneNumber && !OPTIONAL_PHONE_REGEX.test(contactPhone)) {
      setError(t.errPhoneInvalid);
      return;
    }
    if (allowEmail && (!trimmedContactEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedContactEmail))) {
      setError(
        lang === 'ar'
          ? 'يرجى إدخال بريد إلكتروني صالح'
          : lang === 'en'
            ? 'Please enter a valid email address'
            : 'Veuillez saisir une adresse e-mail valide'
      );
      return;
    }
    if (requireSiret && !isSiretValid) {
      setError(
        isProAdminCode
          ? t.errAdminCodeInvalid
          : isFrance
            ? t.errSiretFrance
            : t.errSiretGlobal
      );
      return;
    }
    if (isOfficialProPost && !isAuthorizedForCategory) {
      setError(
        isAdminPost
          ? t.officialNotAuthorizedBody
          : isSchoolPost
            ? t.schoolNotAuthorizedBody
            : isDoctorPost
              ? t.doctorNotAuthorizedBody
              : t.healthNotAuthorizedBody
      );
      return;
    }
    if (!acceptedCharter) {
      setError(t.errAcceptCharter);
      return;
    }
    if (entryMode === 'civil' && !editingPost && civilPostsUsedToday >= 2) {
      setError(t.dailyQuotaReachedBody);
      return;
    }
    const trimmedVideoUrl = videoUrl.trim();
    const isVideoSubmission = category === 'reels' || Boolean(trimmedVideoUrl);
    if (isVideoSubmission && isRegionAdminForTarget) {
      setError(
        lang === 'ar'
          ? 'لا يمكن نشر الفيديوهات خارج مدينتك. اختر مدينتك الحالية لنشر فيديو حقيقي.'
          : lang === 'en'
            ? 'Videos can only be published within your own city of residence.'
            : 'Les vidéos ne peuvent être publiées que dans votre propre ville de résidence.'
      );
      return;
    }
    if (category === 'reels' && !trimmedVideoUrl) {
      setError(
        lang === 'ar'
          ? 'يرجى إضافة ملف فيديو حقيقي (.mp4 أو .webm أو .mov) من مدينتك.'
          : lang === 'en'
            ? 'Please provide a real local video file (.mp4, .webm, or .mov).'
            : 'Veuillez ajouter un vrai fichier vidéo local (.mp4, .webm ou .mov).'
      );
      return;
    }
    if (trimmedVideoUrl && isBlockedSocialVideoUrl(trimmedVideoUrl)) {
      setError(
        lang === 'ar'
          ? 'ممنوع نسخ أو مشاركة فيديوهات من يوتيوب أو تيك توك أو إنستغرام أو فيسبوك. يُسمح فقط بفيديو حقيقي من تصوير السكان أو التجار.'
          : lang === 'en'
            ? 'Copying videos from YouTube, TikTok, Instagram, or Facebook is forbidden. Only real resident/merchant videos are allowed.'
            : 'Interdit de copier des vidéos YouTube, TikTok, Instagram ou Facebook. Seules les vraies vidéos des habitants/commerçants sont acceptées.'
      );
      return;
    }
    if (trimmedVideoUrl && !isAllowedRealVideoUrl(trimmedVideoUrl)) {
      setError(t.reelInvalidUrl);
      return;
    }
    if (isVideoSubmission && !videoAuthenticConfirmed) {
      setError(
        lang === 'ar'
          ? 'يرجى تأكيد أن الفيديو حقيقي ومن تصويرك داخل مدينتك وليس منسوخاً من يوتيوب أو تيك توك.'
          : lang === 'en'
            ? 'Please confirm this video is real, filmed in your city, and not copied from YouTube or TikTok.'
            : 'Veuillez confirmer que cette vidéo est réelle, filmée dans votre ville et non copiée depuis YouTube/TikTok.'
      );
      return;
    }

    let finalOfficialAgency = '';
    let finalSourceLabel = sourceLabel.trim();
    if (isOfficialProPost) {
      if (isAdminPost && !canPublishVerifiedAdmin) {
        if (finalSourceLabel.length < 2) {
          setError(t.errOfficialAgencyRequired);
          return;
        }
        finalOfficialAgency = '';
      } else if (isHealthPost && !canPublishHealth) {
        if (finalSourceLabel.length < 2) {
          setError(t.errOfficialAgencyRequired);
          return;
        }
        finalOfficialAgency = '';
      } else {
        const rawAgency = officialAgency.trim();
        if (rawAgency.length < 2) {
          setError(t.errOfficialAgencyRequired);
          return;
        }
        if (isHealthPost) {
          if (effectiveHealthRole === 'pharmacy') {
            finalOfficialAgency = /^(Pharmacie|صيدلية|Pharmacy)/i.test(rawAgency)
              ? rawAgency
              : `Pharmacie ${rawAgency}`;
          } else {
            finalOfficialAgency = /^(Dr\.?|Médecin|Docteur|طبيب|Doctor)/i.test(rawAgency)
              ? rawAgency
              : `Dr. ${rawAgency}`;
          }
        } else if (isDoctorPost) {
          finalOfficialAgency = /^(Dr\.?|Médecin|Docteur|طبيب|Doctor)/i.test(rawAgency)
            ? rawAgency
            : `Dr. ${rawAgency}`;
        } else {
          finalOfficialAgency = rawAgency;
        }
      }
    }

    const trimmedAddress = address.trim();
    const trimmedPostal = postalCode.trim();
    const combinedAddress =
      trimmedPostal && !trimmedAddress.includes(trimmedPostal)
        ? trimmedAddress
          ? `${trimmedAddress}, ${trimmedPostal}`
          : trimmedPostal
        : trimmedAddress;

    const finalTaggedEntity = (
      isHealthPost
        ? effectiveHealthRole
        : taggedEntity.trim() ||
          (isCivilHashtagPost ? defaultHashtagForCategory : '')
    ).slice(0, FIELD_LIMITS.taggedEntityMax);

    const payload: PostDraftPayload = {
      authorId: authorUid,
      authorName: profile.fullName.trim(),
      contactPhone,
      isPublic: true,
      category,
      title: derivedTitle.slice(0, FIELD_LIMITS.titleMax),
      description: trimmedDesc.slice(0, FIELD_LIMITS.descriptionMax),
      country: effectiveCountry.slice(0, FIELD_LIMITS.countryMax),
      region: effectiveRegion.slice(0, FIELD_LIMITS.regionMax),
      city: effectiveCity.slice(0, FIELD_LIMITS.cityMax),
      neighborhood: displayNeighborhood.slice(0, FIELD_LIMITS.neighborhoodMax),
      address: combinedAddress.slice(0, FIELD_LIMITS.addressMax),
      priceOrPromo: priceOrPromo.trim().slice(0, FIELD_LIMITS.priceOrPromoMax),
      sourceLabel: finalSourceLabel.slice(0, FIELD_LIMITS.sourceLabelMax),
      siret: requireSiret ? normalizedSiret.slice(0, FIELD_LIMITS.siretMax) : '',
      officialAgency:
        isOfficialProPost &&
        (!isAdminPost || canPublishVerifiedAdmin) &&
        (!isHealthPost || canPublishHealth)
          ? finalOfficialAgency.slice(0, FIELD_LIMITS.officialAgencyMax)
          : '',
      isOfficialVerified:
        isOfficialProPost &&
        isAuthorizedForCategory &&
        (!isAdminPost || canPublishVerifiedAdmin) &&
        (!isHealthPost || canPublishHealth),
      imageUrl: imageUrl.slice(0, FIELD_LIMITS.imageUrlMax),
      videoUrl: trimmedVideoUrl.slice(0, FIELD_LIMITS.videoUrlMax),
      taggedEntity: finalTaggedEntity,
      postDomain,
      contactEmail: trimmedContactEmail.slice(0, 120),
      contactChannels: (() => {
        const ch = new Set<ContactChannel>();
        if (sharePhone && contactPhone) ch.add('phone');
        if (allowSms && contactPhone) ch.add('sms');
        if (allowWhatsapp && contactPhone) ch.add('whatsapp');
        if (allowEmail && trimmedContactEmail) ch.add('email');
        if (allowRelay) ch.add('relay');
        return serializeContactChannels(ch);
      })(),
      contactCode: contactCode || generateContactCode(),
      contactMethod: !needsPhoneNumber
        ? ''
        : allowWhatsapp && allowSms
          ? 'both'
          : allowWhatsapp
            ? 'whatsapp'
            : allowSms
              ? 'sms'
              : 'call',
    };

    setSubmitting(true);
    try {
      await onSubmit(payload, editingPost?.id);
      resetForm();
      if (editingPost) {
        onCancelEdit();
      } else {
        onToggleOpen(false);
      }
    } catch {
      setError(t.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  // Hidden shared file inputs for photo & short video attachment
  const fileInputElement = (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handlePickFile}
        className="hidden"
      />
      <input
        ref={videoFileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/*"
        onChange={handlePickVideoFile}
        className="hidden"
      />
      <input
        ref={cameraVideoInputRef}
        type="file"
        accept="video/*"
        capture="environment"
        onChange={handlePickVideoFile}
        className="hidden"
      />
    </>
  );

  const selectedCategoryMeta =
    postCategories.find((cat) => cat.id === category) ?? null;

  // Locked gate: must pick a category/domain from the left column first
  if (!editingPost && !hasSelectedCategory) {
    const ArrowIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
    return (
      <section className="bg-emerald-50/70 border-2 border-emerald-400 rounded-xl p-4 sm:p-5 flex items-start gap-3">
        <span className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
          <ArrowIcon className="w-5 h-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-bold text-emerald-950">
            {t.pickCategoryFirstTitle}
          </h2>
          <p className="text-xs text-emerald-900/90 leading-relaxed">
            {entryMode === 'pro' ? t.pickCategoryFirstPro : t.pickCategoryFirstCivil}
          </p>
        </div>
      </section>
    );
  }

  // Residence lock card when browsing a city where the user does not live (and not controlling its region)
  const residenceBlockedNotice =
    isSignedIn && isProfileComplete && !canPublishHere ? (
      <div className="p-3 rounded-xl border-2 border-amber-300 bg-amber-50 space-y-2">
        <div className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-bold text-amber-950">{t.publishResidentOnlyTitle}</p>
            <p className="text-[11px] text-amber-900 leading-snug">
              {location.city === ALL_CITIES_VALUE
                ? t.publishSelectCityBody.replace('{residence}', residentCity || '—')
                : t.publishResidentOnlyBody
                    .replace('{city}', effectiveCity)
                    .replace('{region}', effectiveRegion)
                    .replace('{residence}', residentCity || '—')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {residentCity && onSwitchToResidentCity && (
            <button
              type="button"
              onClick={onSwitchToResidentCity}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {t.goToMyCityButton.replace('{residence}', residentCity)}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            {t.editProfile}
          </button>
        </div>
      </div>
    ) : null;

  // Collapsed Facebook-style composer bar
  if (!isOpen && !editingPost) {
    if (residenceBlockedNotice) {
      return residenceBlockedNotice;
    }
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        {fileInputElement}
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
            {avatarInitial}
          </span>
          <button
            type="button"
            onClick={() => handleOpenWithDrawer('none')}
            className="flex-1 min-w-0 h-10 px-4 rounded-full bg-slate-100 hover:bg-slate-200/80 text-start text-xs sm:text-sm text-slate-500 transition-colors truncate cursor-pointer"
          >
            {promptText}
          </button>
        </div>

        {/* Exact Facebook-style bottom bar: Choose Location | Add Photo | Add Reel | Tag Administration */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => handleOpenWithDrawer('location')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap truncate cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="truncate">{t.actionPickLocation}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenWithDrawer('photo')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap truncate cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">{t.actionAddPhoto}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenWithDrawer('reel')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap truncate cursor-pointer"
          >
            <Film className="w-4 h-4 text-fuchsia-600 shrink-0" />
            <span className="truncate">{t.actionAddReel}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenWithDrawer('tagAdmin')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap truncate cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">{t.actionTagAdmin}</span>
          </button>
        </div>
      </section>
    );
  }

  // Expanded Facebook-style post box
  return (
    <section
      className={`bg-white border-2 rounded-xl overflow-hidden shadow-xs ${
        entryMode === 'pro' ? 'border-red-500' : 'border-emerald-500'
      }`}
    >
      {fileInputElement}

      {/* Header row */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold text-white shrink-0 ${
              entryMode === 'pro' ? 'bg-red-600' : 'bg-emerald-600'
            }`}
          >
            {entryMode === 'pro' ? t.entryPro : t.entryCivil}
          </span>
          <h2 className="text-sm font-bold text-slate-900 truncate">
            {editingPost ? t.editPostTitle : `${t.publishTitle} ${effectiveCity}`}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            if (editingPost) {
              onCancelEdit();
            } else {
              onToggleOpen(false);
            }
          }}
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          aria-label={t.closeForm}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 sm:p-4">
        {!isSignedIn ? (
          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full text-start text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-3 py-2.5 transition-colors cursor-pointer"
          >
            {t.signInToPublish}
          </button>
        ) : !isProfileComplete ? (
          <button
            type="button"
            onClick={onOpenAccount}
            className="w-full text-start text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg px-3 py-2.5 transition-colors cursor-pointer"
          >
            {t.completeProfileToPublish}
          </button>
        ) : residenceBlockedNotice ? (
          residenceBlockedNotice
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 min-w-0">
            {isRegionAdminForTarget && (
              <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span>{t.regionAdminAllowedBadge.replace('{region}', effectiveRegion)}</span>
              </div>
            )}
            {/* Author + Category audience dropdown + active Location/Tag inline metadata */}
            <div className="flex items-start gap-2.5">
              <span className="w-10 h-10 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {avatarInitial}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                  <span className="font-bold text-slate-900">{profile?.fullName}</span>
                  {taggedEntity.trim() && (
                    <span className="text-xs font-semibold text-blue-700">
                      · {t.taggedPrefix} {taggedEntity.trim()}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-600">
                    <MapPin className="w-3 h-3 text-rose-600 shrink-0" />
                    <span className="truncate">
                      {effectiveCity}
                      {selectedNeighborhood ? ` — ${selectedNeighborhood}` : ''}
                      {address.trim() ? `, ${address.trim()}` : ''}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Active Category chosen from the left column */}
            {selectedCategoryMeta && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${selectedCategoryMeta.activeClass}`}
                  >
                    <CategoryIcon
                      name={selectedCategoryMeta.iconName}
                      className="w-3.5 h-3.5 shrink-0 text-current"
                    />
                    <span>{selectedCategoryMeta.label[lang]}</span>
                  </span>
                </div>
                {!editingPost && (
                  <span className="text-[11px] font-medium text-slate-500">
                    {t.changeFieldHint}
                  </span>
                )}
              </div>
            )}

            {/* Blue writing box containing Title and "Quoi de neuf..." */}
            <div className="rounded-xl border-2 border-blue-500 bg-blue-50/40 p-2.5 sm:p-3 space-y-1.5 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-200 transition-all">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={FIELD_LIMITS.titleMax}
                placeholder={t.postHeadlinePlaceholder}
                className="w-full px-1.5 py-1.5 text-sm font-semibold text-slate-900 placeholder:text-blue-700/70 placeholder:font-normal bg-transparent border-b border-blue-200 focus:border-blue-500 outline-none"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                autoFocus
                rows={4}
                maxLength={FIELD_LIMITS.descriptionMax}
                placeholder={promptText}
                className="w-full px-1.5 py-1.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-blue-700/60 bg-transparent outline-none resize-y min-h-[100px]"
              />
            </div>

            {/* Attached Photo Preview */}
            {imageUrl && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <img
                  src={imageUrl}
                  alt={title || promptText}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-72 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  aria-label={t.removePhoto}
                  className="absolute top-2 end-2 w-8 h-8 rounded-full bg-slate-900/75 text-white hover:bg-slate-900 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Citizen Hashtag Notice (Civile posting in Admin / Health / Schools) */}
            {isCivilHashtagPost && (
              <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/70 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                  <Hash className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{t.civilHashtagNoticeTitle}</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-snug">
                  {t.civilHashtagNoticeBody}
                </p>
                <div className="pt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                  <span>#</span>
                  <span>{taggedEntity.trim() || defaultHashtagForCategory}</span>
                </div>
              </div>
            )}

            {/* Anti-Fraud Gate: Mandatory 14-digit Admin Code for Administrations, or SIRET / Registry for other Pro posts */}
            {requireSiret && (
              <div
                className={`p-3 rounded-lg border space-y-1.5 ${
                  isProAdminCode
                    ? 'border-blue-200 bg-blue-50/70'
                    : 'border-amber-200 bg-amber-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label
                    className={`flex items-center gap-1.5 text-xs font-bold ${
                      isProAdminCode ? 'text-blue-900' : 'text-amber-900'
                    }`}
                  >
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 ${
                        isProAdminCode ? 'text-blue-700' : 'text-amber-700'
                      }`}
                    />
                    <span>
                      {isProAdminCode
                        ? t.adminCodeLabel
                        : isFrance
                          ? t.siretLabelFrance
                          : t.siretLabelGlobal}
                    </span>
                  </label>
                  {isSiretValid && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>
                        {isProAdminCode ? t.adminCodeValidBadge : t.siretValidBadge}
                      </span>
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  inputMode={isProAdminCode || isFrance ? 'numeric' : 'text'}
                  value={siret}
                  onChange={(e) => {
                    const nextVal = isProAdminCode
                      ? e.target.value.replace(/[^0-9\s]/g, '')
                      : e.target.value;
                    setSiret(nextVal);
                  }}
                  required
                  maxLength={isProAdminCode ? 20 : FIELD_LIMITS.siretMax}
                  placeholder={
                    isProAdminCode
                      ? t.adminCodePlaceholder
                      : isFrance
                        ? t.siretPlaceholderFrance
                        : t.siretPlaceholderGlobal
                  }
                  className={`w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border rounded-lg outline-none ${
                    isProAdminCode
                      ? 'border-blue-300 focus:border-blue-600'
                      : 'border-amber-300 focus:border-amber-600'
                  }`}
                />
                <p className="text-[11px] text-slate-600 leading-snug">
                  {lang === 'ar'
                    ? 'سري: يُستخدم رقم SIRET للتحقق الداخلي من طرف التطبيق فقط ولا يظهر للعموم.'
                    : lang === 'en'
                      ? 'Private: your SIRET number is used only by the app for verification and is never shown publicly.'
                      : 'Confidentiel : le numéro SIRET est utilisé uniquement par l’application pour vérification et n’est jamais affiché au public.'}
                </p>
              </div>
            )}

            {/* Admin Category strictly reserved for verified official accounts */}
            {isOfficialProPost &&
              isAdminPost &&
              (canPublishVerifiedAdmin ? (
                <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/70 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                    <BadgeCheck className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>{t.officialBadge}</span>
                  </div>
                  <p className="text-[11px] text-blue-800">{t.officialAuthorizedHint}</p>
                  <div>
                    <label className="block text-[11px] font-semibold text-blue-900 mb-1">
                      {t.officialAgencyLabel}
                    </label>
                    <input
                      type="text"
                      value={officialAgency}
                      onChange={(e) => setOfficialAgency(e.target.value)}
                      required
                      maxLength={FIELD_LIMITS.officialAgencyMax}
                      placeholder={t.officialAgencyPlaceholder}
                      className="w-full h-9 px-3 text-sm bg-white border border-blue-300 rounded-lg focus:border-blue-600 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-rose-900">{t.officialNotAuthorizedTitle}</p>
                    <p className="text-[11px] text-rose-800 leading-snug">
                      {t.officialNotAuthorizedBody}
                    </p>
                  </div>
                </div>
              ))}

            {isOfficialProPost &&
              isSchoolPost &&
              (verifiedRoles.school ? (
                <div className="p-3 rounded-lg border border-violet-200 bg-violet-50/70 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-violet-900">
                    <BadgeCheck className="w-4 h-4 text-violet-700 shrink-0" />
                    <span>{t.schoolBadge}</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-violet-900 mb-1">
                      {t.schoolNameLabel}
                    </label>
                    <input
                      type="text"
                      value={officialAgency}
                      onChange={(e) => setOfficialAgency(e.target.value)}
                      required
                      maxLength={FIELD_LIMITS.officialAgencyMax}
                      placeholder={t.schoolNamePlaceholder}
                      className="w-full h-9 px-3 text-sm bg-white border border-violet-300 rounded-lg focus:border-violet-600 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-rose-900">{t.schoolBadge}</p>
                    <p className="text-[11px] text-rose-800 leading-snug">
                      {t.schoolNotAuthorizedBody}
                    </p>
                  </div>
                </div>
              ))}

            {isOfficialProPost && isHealthPost && (
              <div className="p-3 rounded-lg border border-rose-200 bg-rose-50/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-rose-950 flex items-center gap-1.5">
                    <span>{t.healthRoleLabel}</span>
                  </div>
                  {canPublishHealth && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>{t.officialBadge}</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHealthSubRole('pharmacy')}
                    className={`h-9 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      healthSubRole === 'pharmacy'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-emerald-950 border-emerald-200 hover:bg-emerald-50'
                    }`}
                  >
                    <span>💊</span>
                    <span>{t.pharmacyRoleOption}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHealthSubRole('doctor')}
                    className={`h-9 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      healthSubRole === 'doctor'
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-white text-sky-950 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    <span>🩺</span>
                    <span>{t.doctorRoleOption}</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-rose-950 mb-1">
                    {healthSubRole === 'pharmacy' ? t.pharmacyBadge : t.doctorNameLabel}
                  </label>
                  <input
                    type="text"
                    value={canPublishHealth ? officialAgency : sourceLabel}
                    onChange={(e) =>
                      canPublishHealth
                        ? setOfficialAgency(e.target.value)
                        : setSourceLabel(e.target.value)
                    }
                    required
                    maxLength={
                      canPublishHealth
                        ? FIELD_LIMITS.officialAgencyMax
                        : FIELD_LIMITS.sourceLabelMax
                    }
                    placeholder={
                      healthSubRole === 'pharmacy'
                        ? t.pharmacyNamePlaceholder
                        : t.doctorNamePlaceholder
                    }
                    className="w-full h-9 px-3 text-sm bg-white border border-rose-300 rounded-lg focus:border-rose-600 outline-none"
                  />
                </div>
              </div>
            )}

            {isOfficialProPost &&
              isDoctorPost &&
              (verifiedRoles.doctor ? (
                <div className="p-3 rounded-lg border border-sky-200 bg-sky-50/70 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
                    <BadgeCheck className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>{t.doctorBadge}</span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-sky-900 mb-1">
                      {t.doctorNameLabel}
                    </label>
                    <input
                      type="text"
                      value={officialAgency}
                      onChange={(e) => setOfficialAgency(e.target.value)}
                      required
                      maxLength={FIELD_LIMITS.officialAgencyMax}
                      placeholder={t.doctorNamePlaceholder}
                      className="w-full h-9 px-3 text-sm bg-white border border-sky-300 rounded-lg focus:border-sky-600 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-rose-900">{t.doctorBadge}</p>
                    <p className="text-[11px] text-rose-800 leading-snug">
                      {t.doctorNotAuthorizedBody}
                    </p>
                  </div>
                </div>
              ))}

            {/* Green "Add to your post" box right beneath the blue writing box */}
            <div className="border-2 border-emerald-500 bg-emerald-50/40 rounded-xl px-2.5 sm:px-3 py-2.5 space-y-2 min-w-0 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-900">{t.addToPostLabel}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleDrawer('location')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeDrawer === 'location' || address.trim() || selectedNeighborhood
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{t.actionPickLocation}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      imageUrl
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <ImagePlus className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t.actionAddPhoto}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleDrawer('reel')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeDrawer === 'reel' || category === 'reels' || videoUrl.trim()
                        ? 'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200'
                        : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <Film className="w-4 h-4 text-fuchsia-600 shrink-0" />
                    <span>{t.actionAddReel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleDrawer('tagAdmin')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeDrawer === 'tagAdmin' || taggedEntity.trim()
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{t.actionTagAdmin}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleDrawer('extras')}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeDrawer === 'extras'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                    }`}
                    aria-label={t.composerDetailsOptional}
                  >
                    <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                    {activeDrawer === 'extras' ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Single dropdown field for Intended Domain right below Photo & Admin */}
              <div className="pt-2 border-t border-emerald-200 flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 min-w-0">
                <label
                  htmlFor="composer-post-domain"
                  className="text-xs font-bold text-emerald-900 whitespace-nowrap shrink-0"
                >
                  {t.postDomainLabel}
                </label>
                <select
                  id="composer-post-domain"
                  value={postDomain}
                  onChange={(e) => setPostDomain(e.target.value as PostDomain | '')}
                  className={`flex-1 min-w-[110px] w-full sm:w-auto h-9 px-2 text-xs font-semibold rounded-lg border outline-none cursor-pointer transition-colors ${
                    postDomain
                      ? entryMode === 'pro'
                        ? 'bg-red-50 border-red-300 text-red-800 focus:border-red-500'
                        : 'bg-blue-50 border-blue-300 text-blue-800 focus:border-blue-500'
                      : 'bg-white border-emerald-300 text-slate-700 focus:border-emerald-600'
                  }`}
                >
                  <option value="">{t.postDomainHint}</option>
                  {(entryMode === 'pro' ? PRO_POST_DOMAINS : CIVIL_POST_DOMAINS).map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label[lang]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Drawer: Record or Upload Real Short Local Video (max 30s, compressed) */}
            {(activeDrawer === 'reel' || category === 'reels' || Boolean(videoUrl.trim())) && (
              <div className="p-3 rounded-lg bg-fuchsia-50/70 border border-fuchsia-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <label className="text-xs font-bold text-fuchsia-950 flex items-center gap-1.5">
                    <Film className="w-4 h-4 text-fuchsia-600 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'فيديو محلي حقيقي (الحد الأقصى 30 ثانية — ضغط تلقائي)'
                        : lang === 'en'
                          ? 'Real local video (max 30s — auto-compressed)'
                          : 'Vidéo locale réelle (max 30s — compression auto)'}
                    </span>
                  </label>
                  {videoSizeLabel && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10.5px] font-bold font-mono">
                      {videoSizeLabel}
                    </span>
                  )}
                </div>

                <div className="p-2 rounded-md bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed font-medium">
                  {lang === 'ar'
                    ? '⛔ يُمنع نسخ روابط YouTube أو TikTok أو Instagram أو Facebook. صوّر أو ارفع فيديو حقيقياً لا يتجاوز 30 ثانية من مدينتك فقط.'
                    : lang === 'en'
                      ? '⛔ YouTube, TikTok, Instagram, and Facebook links are blocked. Record or upload a real video (max 30s) filmed in your city.'
                      : '⛔ Les liens YouTube, TikTok, Instagram et Facebook sont interdits. Filmez ou importez une vraie vidéo (max 30s) de votre ville.'}
                </div>

                {isRegionAdminForTarget && (
                  <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
                    {lang === 'ar'
                      ? 'لا يمكن نشر فيديو خارج نطاق مدينة سكنك.'
                      : lang === 'en'
                        ? 'You cannot publish a video outside your city of residence.'
                        : 'Impossible de publier une vidéo hors de votre ville de résidence.'}
                  </p>
                )}

                {/* Single Unified Box: Record OR Upload Short Local Video */}
                {!cameraRecording && (
                  <div className="rounded-xl border-2 border-dashed border-fuchsia-300 bg-white p-2 space-y-2">
                    <button
                      type="button"
                      disabled={videoUploadBusy}
                      onClick={() => setVideoPickerOpen((prev) => !prev)}
                      className="w-full h-10 px-3 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-colors"
                    >
                      {videoUploadBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <Film className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {videoUploadBusy
                          ? lang === 'ar'
                            ? 'جاري الضغط والرفع...'
                            : lang === 'en'
                              ? 'Compressing & uploading...'
                              : 'Compression et envoi...'
                          : lang === 'ar'
                            ? 'تصوير أو تحميل فيديو (حتى 30 ثانية)'
                            : lang === 'en'
                              ? 'Record or Upload Video (max 30s)'
                              : 'Filmer ou charger une vidéo (max 30s)'}
                      </span>
                      {!videoUploadBusy && (
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            videoPickerOpen ? 'rotate-180' : ''
                          }`}
                        />
                      )}
                    </button>

                    {videoPickerOpen && !videoUploadBusy && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setVideoPickerOpen(false);
                            void handleStartCameraRecord();
                          }}
                          className="flex-1 min-w-[140px] h-9 px-3 rounded-lg bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Camera className="w-4 h-4 text-fuchsia-700 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'استخدام كاميرا الهاتف'
                              : lang === 'en'
                                ? 'Use phone camera'
                                : 'Caméra du téléphone'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setVideoPickerOpen(false);
                            videoFileInputRef.current?.click();
                          }}
                          className="flex-1 min-w-[140px] h-9 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <FolderOpen className="w-4 h-4 text-slate-700 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? 'الدخول للفيشي'
                              : lang === 'en'
                                ? 'Open files'
                                : 'Ouvrir les fichiers'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Camera Recording Surface with 30s countdown */}
                {cameraRecording && (
                  <div className="rounded-xl overflow-hidden border-2 border-rose-500 bg-black space-y-2 p-2">
                    <div className="relative aspect-[9/16] max-h-72 mx-auto bg-slate-950 rounded-lg overflow-hidden flex items-center justify-center">
                      <video
                        ref={liveCameraVideoRef}
                        muted
                        playsInline
                        autoPlay
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 inset-x-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold font-mono">
                          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                          <span>
                            00:{String(recordSeconds).padStart(2, '0')} / 00:{MAX_VIDEO_DURATION_SECONDS}
                          </span>
                        </span>
                      </div>
                      <div className="absolute bottom-0 inset-x-0 h-1.5 bg-white/25">
                        <div
                          className="h-full bg-rose-500 transition-all duration-200"
                          style={{
                            width: `${Math.min(100, (recordSeconds / MAX_VIDEO_DURATION_SECONDS) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStopCameraRecord(false)}
                        className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {lang === 'ar'
                            ? 'إيقاف وحفظ الفيديو'
                            : lang === 'en'
                              ? 'Stop & Save'
                              : 'Arrêter et enregistrer'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStopCameraRecord(true)}
                        className="h-9 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t.cancelButton}
                      </button>
                    </div>
                  </div>
                )}

                {/* Uploaded Video Preview + Remove button */}
                {videoUrl.trim() && parseReelMedia(videoUrl) && (
                  <div className="relative rounded-xl overflow-hidden border border-fuchsia-300 bg-black">
                    <video
                      src={videoUrl.trim()}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full max-h-64 object-contain mx-auto"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setVideoUrl('');
                        setVideoSizeLabel('');
                      }}
                      aria-label={t.clearSearch}
                      className="absolute top-2 end-2 w-7 h-7 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Subtle toggle for optional direct .mp4/.webm URL */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowVideoUrlInput((prev) => !prev)}
                    className="text-[11px] font-semibold text-fuchsia-700 hover:text-fuchsia-900 underline cursor-pointer"
                  >
                    {lang === 'ar'
                      ? showVideoUrlInput
                        ? 'إخفاء رابط الفيديو المباشر'
                        : 'أو لصق رابط ملف فيديو مباشر (.mp4)'
                      : lang === 'en'
                        ? showVideoUrlInput
                          ? 'Hide direct video link'
                          : 'Or paste a direct .mp4 video link'
                        : showVideoUrlInput
                          ? 'Masquer le lien direct'
                          : 'Ou coller un lien vidéo direct (.mp4)'}
                  </button>
                </div>

                {showVideoUrlInput && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      dir="ltr"
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoSizeLabel('');
                        setVideoUrl(e.target.value);
                      }}
                      maxLength={FIELD_LIMITS.videoUrlMax}
                      placeholder={t.reelUrlPlaceholder}
                      className="flex-1 min-w-0 h-8 px-2.5 text-[11px] bg-white border border-fuchsia-200 rounded-lg focus:border-fuchsia-600 outline-none"
                    />
                    {videoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl('');
                          setVideoSizeLabel('');
                        }}
                        aria-label={t.clearSearch}
                        className="w-8 h-8 rounded-lg bg-white border border-fuchsia-200 text-slate-600 hover:bg-fuchsia-100 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {videoUrl.trim() && (() => {
                  if (isBlockedSocialVideoUrl(videoUrl)) {
                    return (
                      <p className="text-[11px] font-bold text-rose-600">
                        {lang === 'ar'
                          ? '⛔ هذا الرابط من يوتيوب أو تيك توك أو شبكة خارجية وهو مرفوض.'
                          : lang === 'en'
                            ? '⛔ External social video link blocked (YouTube/TikTok/Instagram/Facebook).'
                            : '⛔ Lien social externe bloqué (YouTube/TikTok/Instagram/Facebook).'}
                      </p>
                    );
                  }
                  const parsed = parseReelMedia(videoUrl);
                  if (!parsed) {
                    return <p className="text-[11px] font-medium text-rose-600">{t.reelInvalidUrl}</p>;
                  }
                  return (
                    <p className="text-[11px] font-semibold text-emerald-700">
                      ✓ {parsed.providerLabel} — {lang === 'ar' ? 'فيديو محلي جاهز للنشر' : lang === 'en' ? 'Local video ready to publish' : 'Vidéo locale prête à publier'}
                    </p>
                  );
                })()}

                <label className="flex items-start gap-2 pt-0.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={videoAuthenticConfirmed}
                    onChange={(e) => setVideoAuthenticConfirmed(e.target.checked)}
                    className="mt-0.5 accent-fuchsia-700 w-4 h-4 shrink-0 cursor-pointer"
                  />
                  <span className="text-[11px] font-semibold text-fuchsia-950 leading-snug">
                    {lang === 'ar'
                      ? 'أؤكد أن هذا الفيديو حقيقي ومن تصويري داخل مدينتي (سكان أو تجار)، وليس منسوخاً من يوتيوب أو تيك توك أو أي موقع خارجي.'
                      : lang === 'en'
                        ? 'I confirm this is a real video filmed in my city (resident or merchant), not copied from YouTube, TikTok, or any external site.'
                        : 'Je confirme que cette vidéo est réelle, filmée dans ma ville (habitant ou commerçant), et non copiée depuis YouTube, TikTok ou un site externe.'}
                  </span>
                </label>
              </div>
            )}

            {/* Active Drawer: Choose Location */}
            {activeDrawer === 'location' && (
              <div className="p-3 rounded-lg bg-rose-50/50 border border-rose-200 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.neighborhoodLabel}
                  </label>
                  <select
                    value={selectedNeighborhood}
                    onChange={(e) => setSelectedNeighborhood(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-rose-400 outline-none cursor-pointer"
                  >
                    <option value="">{t.allNeighborhoods}</option>
                    {neighborhoodChoices.map((hood) => (
                      <option key={hood} value={hood}>
                        {hood}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.customPlaceToggle} / {t.addressLabel}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={FIELD_LIMITS.addressMax}
                    placeholder={t.customPlaceTitle}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-rose-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {t.postalCodeLabel}
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    maxLength={16}
                    placeholder={t.postalCodePlaceholder}
                    className="w-full h-9 px-3 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:border-rose-400 outline-none"
                  />
                </div>
              </div>
            )}

            {/* Active Drawer: Tag an Administration */}
            {activeDrawer === 'tagAdmin' && (
              <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-200 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {ADMIN_TAG_PRESETS[lang].map((preset) => {
                    const selected = taggedEntity === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setTaggedEntity(selected ? '' : preset)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={taggedEntity}
                    onChange={(e) => setTaggedEntity(e.target.value)}
                    maxLength={FIELD_LIMITS.taggedEntityMax}
                    placeholder={t.tagAdminPlaceholder}
                    className="flex-1 h-9 px-3 text-xs bg-white border border-blue-200 rounded-lg focus:border-blue-500 outline-none"
                  />
                  {taggedEntity && (
                    <button
                      type="button"
                      onClick={() => setTaggedEntity('')}
                      className="h-9 px-2.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      {t.clearSearch}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Active Drawer: Optional Trade / Price */}
            {activeDrawer === 'extras' && (
              <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 h-9 focus-within:border-amber-500">
                  <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={sourceLabel}
                    onChange={(e) => setSourceLabel(e.target.value)}
                    maxLength={FIELD_LIMITS.sourceLabelMax}
                    placeholder={t.sourcePlaceholder}
                    aria-label={t.sourceLabel}
                    className="flex-1 min-w-0 text-xs bg-transparent outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 h-9 focus-within:border-amber-500">
                  <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={priceOrPromo}
                    onChange={(e) => setPriceOrPromo(e.target.value)}
                    maxLength={FIELD_LIMITS.priceOrPromoMax}
                    placeholder={t.pricePlaceholder}
                    aria-label={t.priceLabel}
                    className="flex-1 min-w-0 text-xs bg-transparent outline-none"
                  />
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'كيف يمكن التواصل معك؟'
                      : lang === 'en'
                        ? 'How can people contact you?'
                        : 'Comment vous contacter ?'}
                  </span>
                </span>
                <span className="text-[10.5px] font-bold font-mono text-indigo-800 bg-white border border-indigo-200 px-2 py-0.5 rounded-md">
                  {lang === 'ar' ? 'كود الربط:' : 'Code :'} {contactCode}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSharePhone((prev) => !prev)}
                  aria-pressed={sharePhone}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    sharePhone
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <Phone className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'إظهار الرقم' : lang === 'en' ? 'Show phone' : 'Afficher n°'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAllowWhatsapp((prev) => !prev)}
                  aria-pressed={allowWhatsapp}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    allowWhatsapp
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-700'
                  }`}
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAllowSms((prev) => !prev)}
                  aria-pressed={allowSms}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    allowSms
                      ? 'bg-sky-600 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-sky-400 hover:text-sky-700'
                  }`}
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>SMS</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAllowEmail((prev) => {
                      const next = !prev;
                      if (next && !contactEmailInput && profile?.email) {
                        setContactEmailInput(profile.email);
                      }
                      return next;
                    });
                  }}
                  aria-pressed={allowEmail}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    allowEmail
                      ? 'bg-violet-600 text-white border-violet-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-violet-400 hover:text-violet-700'
                  }`}
                >
                  <Mail className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'الإيميل' : lang === 'en' ? 'Email' : 'E-mail'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAllowRelay((prev) => !prev)}
                  aria-pressed={allowRelay}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    allowRelay
                      ? 'bg-indigo-700 text-white border-indigo-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:text-indigo-700'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    {lang === 'ar'
                      ? 'كود التطبيق (آمن)'
                      : lang === 'en'
                        ? 'App code (private)'
                        : 'Code appli (privé)'}
                  </span>
                </button>
              </div>

              {(sharePhone || allowWhatsapp || allowSms) && profile?.phone && (
                <p className="text-[11px] text-slate-600">
                  {lang === 'ar' ? 'الرقم المستخدم:' : lang === 'en' ? 'Phone used:' : 'Numéro utilisé :'}{' '}
                  <span className="font-mono font-bold text-slate-800" dir="ltr">
                    {profile.phone}
                  </span>
                </p>
              )}

              {allowEmail && (
                <div className="flex items-center gap-1.5 bg-white border border-violet-200 rounded-lg px-2.5 h-8.5">
                  <Mail className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <input
                    type="email"
                    dir="ltr"
                    value={contactEmailInput}
                    onChange={(e) => setContactEmailInput(e.target.value)}
                    maxLength={120}
                    placeholder="contact@exemple.fr"
                    className="flex-1 min-w-0 text-xs bg-transparent outline-none text-slate-900"
                  />
                </div>
              )}

              <p className="text-[10.5px] text-indigo-900/80 leading-snug">
                {lang === 'ar'
                  ? 'لا يظهر رقمك أو بريدك الإلكتروني إلا إذا فعّلت إظهارهما أعلاه. مع «كود التطبيق» يصلك كل طلب تواصل داخل صندوق رسائلك وتختار طريقة الرد.'
                  : lang === 'en'
                    ? 'Your phone or email stays hidden unless toggled on. With the App code, inquiries land safely in your inbox.'
                    : 'Votre numéro et e-mail restent cachés sauf si vous les activez. Avec le Code appli, les demandes arrivent dans votre messagerie.'}
              </p>
            </div>

            {/* Legal Warning & Safety Charter */}
            <div className="p-2.5 rounded-lg border border-amber-300 bg-amber-50 text-[11px] leading-snug text-amber-950">
              <p>{t.legalWarningText}</p>
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acceptedCharter}
                onChange={(e) => {
                  setAcceptedCharter(e.target.checked);
                  if (e.target.checked && error === t.errAcceptCharter) {
                    setError('');
                  }
                }}
                className="w-4 h-4 mt-0.5 rounded border-slate-300 accent-slate-900 shrink-0"
              />
              <span className="leading-snug font-medium">{t.acceptCharterLabel}</span>
            </label>

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            {/* Daily quota indicator for Particulier (max 2 posts/day) */}
            {entryMode === 'civil' && !editingPost && (
              <div
                className={`px-2.5 py-2 rounded-lg border text-[11px] leading-snug ${
                  civilPostsUsedToday >= 2
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-blue-50 border-blue-200 text-blue-800'
                }`}
              >
                {civilPostsUsedToday >= 2 ? (
                  <p>
                    <strong className="font-bold">{t.dailyQuotaReachedTitle}:</strong>{' '}
                    {t.dailyQuotaReachedBody}
                  </p>
                ) : (
                  <p className="font-semibold">
                    {t.dailyQuotaRemaining.replace(
                      '{n}',
                      String(Math.max(0, 2 - civilPostsUsedToday))
                    )}
                  </p>
                )}
              </div>
            )}

            {/* Full-width Facebook-style Publish button */}
            <div className="flex items-center gap-2 pt-1">
              {editingPost && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="h-10 px-4 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  {t.cancelButton}
                </button>
              )}
              <button
                type="submit"
                disabled={
                  submitting ||
                  !acceptedCharter ||
                  (entryMode === 'civil' && !editingPost && civilPostsUsedToday >= 2) ||
                  (isOfficialProPost && !isAuthorizedForCategory)
                }
                className={`flex-1 h-10 text-sm font-bold text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer ${
                  entryMode === 'pro'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {submitting
                  ? t.publishing
                  : editingPost
                  ? t.updateSubmit
                  : t.publishSubmit}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
