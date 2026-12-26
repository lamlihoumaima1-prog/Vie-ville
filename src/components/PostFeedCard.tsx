import { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Copy,
  Flag,
  Hash,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Repeat,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  formatWhatsAppDigits,
  getPostContactCode,
  parseContactChannels,
} from '../utils/contactRelay';
import {
  POST_DOMAIN_OPTIONS,
  formatSiretDisplay,
  type CategoryDefinition,
  type Language,
  type LocalPost,
  type PostReactionCounts,
  type PostReactionType,
} from '../types';
import { getCategoryMetaFromList, isProPostItem } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { parseReelMedia } from '../utils/reelMedia';
import type { Translations } from '../data/i18n';

interface PostFeedCardProps {
  post: LocalPost;
  allCategories: CategoryDefinition[];
  lang: Language;
  t: Translations;
  isAuthor: boolean;
  canDelete?: boolean;
  onEdit: (post: LocalPost) => void;
  onDelete: (postId: string) => Promise<void>;
  onReport: (post: LocalPost) => void;
  onOpenContactRelay?: (post: LocalPost) => void;
}

function formatDate(post: LocalPost, lang: Language, justNow: string): string {
  if (!post.createdAt) return justNow;
  const date = post.createdAt.toDate();
  const locale = lang === 'ar' ? 'ar' : lang === 'en' ? 'en-US' : 'fr-FR';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function PostFeedCard({
  post,
  allCategories,
  lang,
  t,
  isAuthor,
  canDelete = false,
  onEdit,
  onDelete,
  onReport,
  onOpenContactRelay,
}: PostFeedCardProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [showDuplicates, setShowDuplicates] = useState(false);

  // Social Reactions: أعجبني 👍, قلب ❤️, أحزنني 😢, أخافني 😱
  const storageReactionKey = `amigo_rx_${post.id}`;
  const storageCountsKey = `amigo_counts_${post.id}`;

  const [userReaction, setUserReaction] = useState<PostReactionType | null>(() => {
    try {
      const stored = localStorage.getItem(storageReactionKey);
      if (stored === 'like' || stored === 'love' || stored === 'sad' || stored === 'scared') {
        return stored;
      }
    } catch {
      // Ignore
    }
    return null;
  });

  const [counts, setCounts] = useState<PostReactionCounts>(() => {
    let hash = 0;
    for (let i = 0; i < post.id.length; i++) {
      hash = (hash << 5) - hash + post.id.charCodeAt(i);
      hash |= 0;
    }
    const abs = Math.abs(hash);
    const baseLike = (abs % 7) + 1;
    const baseLove = Math.floor(abs / 7) % 5;
    const baseSad = Math.floor(abs / 35) % 2;
    const baseScared = Math.floor(abs / 70) % 2;

    try {
      const storedCounts = localStorage.getItem(storageCountsKey);
      if (storedCounts) {
        const parsed = JSON.parse(storedCounts);
        return {
          like: Number(parsed.like ?? baseLike),
          love: Number(parsed.love ?? baseLove),
          sad: Number(parsed.sad ?? baseSad),
          scared: Number(parsed.scared ?? baseScared),
        };
      }
    } catch {
      // Ignore
    }

    return {
      like: baseLike,
      love: baseLove,
      sad: baseSad,
      scared: baseScared,
    };
  });

  const handleToggleReaction = (type: PostReactionType) => {
    setCounts((prev) => {
      const next = { ...prev };
      if (userReaction === type) {
        next[type] = Math.max(0, next[type] - 1);
        try {
          localStorage.removeItem(storageReactionKey);
          localStorage.setItem(storageCountsKey, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setUserReaction(null);
      } else {
        if (userReaction) {
          next[userReaction] = Math.max(0, next[userReaction] - 1);
        }
        next[type] = next[type] + 1;
        try {
          localStorage.setItem(storageReactionKey, type);
          localStorage.setItem(storageCountsKey, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setUserReaction(type);
      }
      return next;
    });
  };

  const meta = getCategoryMetaFromList(post.category, allCategories);
  const isProPost = isProPostItem(post, allCategories);

  const handleCopyPhone = async () => {
    if (!post.contactPhone) return;
    try {
      await navigator.clipboard.writeText(post.contactPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  return (
    <article
      className={`bg-white border-2 rounded-xl p-3.5 sm:p-4 transition-colors ${
        isProPost
          ? 'border-red-500 hover:border-red-600'
          : 'border-emerald-500 hover:border-emerald-600'
      }`}
    >
      {/* Unboxed Header Metadata */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.softBgClass} ${meta.iconColorClass}`}
          >
            <CategoryIcon name={meta.iconName} className="w-4 h-4" />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold leading-none text-white ${
                  isProPost ? 'bg-red-600' : 'bg-emerald-600'
                }`}
              >
                {isProPost ? t.entryPro : t.entryCivil}
              </span>
              <span className={`font-semibold ${meta.iconColorClass}`}>{meta.label[lang]}</span>
              {post.sourceLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 font-medium">{post.sourceLabel}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDate(post, lang, t.justNow)}</span>
              {post.repeatCount && post.repeatCount > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-600 text-white font-bold text-[10.5px] shadow-2xs">
                    <Repeat className="w-3 h-3 text-white" />
                    <span>{t.repeatCountBadge.replace('{count}', String(post.repeatCount))}</span>
                  </span>
                </>
              )}
            </div>

            <h3 className="text-[14.5px] sm:text-[15.5px] font-bold text-slate-900 leading-snug mt-0.5">
              {post.title}
            </h3>
          </div>
        </div>

        {post.priceOrPromo && (
          <span className="text-xs font-semibold font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0 pt-0.5">
            {post.priceOrPromo}
          </span>
        )}
      </div>

      {/* Anti-Fraud Verification Line (Admin Code for admin/schools/health/doctor, SIRET for companies) */}
      {post.siret && (() => {
        const isAdminCodeBadge =
          post.category === 'admin' ||
          post.category === 'schools' ||
          post.category === 'health' ||
          post.category === 'doctor';
        return (
          <div
            className={`mt-2.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${
              isAdminCodeBadge
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <ShieldCheck
              className={`w-3.5 h-3.5 shrink-0 ${
                isAdminCodeBadge ? 'text-blue-700' : 'text-emerald-700'
              }`}
            />
            <span>
              {isAdminCodeBadge ? t.verifiedAdminCodeBadge : t.verifiedCompanyBadge}
            </span>
            <span
              aria-hidden="true"
              className={isAdminCodeBadge ? 'text-blue-400' : 'text-emerald-400'}
            >
              ·
            </span>
            <span
              className={`font-mono tabular-nums font-medium ${
                isAdminCodeBadge ? 'text-blue-900' : 'text-emerald-900'
              }`}
            >
              {formatSiretDisplay(post.siret)}
            </span>
          </div>
        );
      })()}

      {post.category === 'admin' && post.isOfficialVerified && (
        <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
          <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-blue-700" />
          <span>{t.officialBadge}</span>
          {post.officialAgency && (
            <>
              <span aria-hidden="true" className="text-blue-400">·</span>
              <span className="font-medium text-blue-900">{post.officialAgency}</span>
            </>
          )}
        </div>
      )}

      {post.category === 'schools' && post.isOfficialVerified && (
        <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-2.5 py-1 rounded-md bg-violet-50 border border-violet-200 text-xs font-semibold text-violet-800">
          <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-violet-700" />
          <span>{t.schoolBadge}</span>
          {post.officialAgency && (
            <>
              <span aria-hidden="true" className="text-violet-400">·</span>
              <span className="font-medium text-violet-900">{post.officialAgency}</span>
            </>
          )}
        </div>
      )}

      {(post.category === 'health' || post.category === 'doctor') && (() => {
        const isDoc =
          post.category === 'doctor' ||
          post.taggedEntity === 'doctor' ||
          /^(Dr\b|Docteur|طبيب|Doctor|Médecin)/i.test(post.officialAgency || post.sourceLabel || post.title);
        const name = post.officialAgency || post.sourceLabel;

        return isDoc ? (
          <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800">
            {post.isOfficialVerified ? (
              <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-sky-700" />
            ) : (
              <span className="text-xs">🩺</span>
            )}
            <span>{t.doctorBadge}</span>
            {name && (
              <>
                <span aria-hidden="true" className="text-sky-400">·</span>
                <span className="font-medium text-sky-900">{name}</span>
              </>
            )}
          </div>
        ) : (
          <div className="mt-2.5 inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {post.isOfficialVerified ? (
              <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            ) : (
              <span className="text-xs">💊</span>
            )}
            <span>{t.pharmacyBadge}</span>
            {name && (
              <>
                <span aria-hidden="true" className="text-emerald-400">·</span>
                <span className="font-medium text-emerald-900">{name}</span>
              </>
            )}
          </div>
        );
      })()}

      {/* Body */}
      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mt-2.5 whitespace-pre-line">
        {post.description}
      </p>

      {/* Repeated News Occurrences & Sources */}
      {post.duplicatePosts && post.duplicatePosts.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-amber-200/70">
          <button
            type="button"
            onClick={() => setShowDuplicates((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 hover:text-amber-950 bg-amber-100/80 hover:bg-amber-200/80 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
          >
            <Repeat className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              {showDuplicates
                ? t.hideDuplicateSources
                : t.viewDuplicateSources.replace('{count}', String(post.duplicatePosts.length))}
            </span>
          </button>

          {showDuplicates && (
            <div className="mt-2 space-y-2 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5 text-xs">
              <p className="font-semibold text-amber-950 flex items-center gap-1">
                <span>📣</span>
                <span>{t.reportedByOthers}</span>
              </p>
              <div className="space-y-2 divide-y divide-amber-200/60">
                {post.duplicatePosts.map((dup, idx) => (
                  <div key={dup.id || idx} className="pt-2 first:pt-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-medium">
                      <span className="font-bold text-slate-900">{dup.authorName || dup.sourceLabel || '—'}</span>
                      <span className="tabular-nums">{formatDate(dup, lang, t.justNow)}</span>
                    </div>
                    {dup.neighborhood && (
                      <p className="text-[10.5px] text-slate-500 mt-0.5">
                        📍 {dup.city} — {dup.neighborhood}
                      </p>
                    )}
                    {dup.description && dup.description !== post.description && (
                      <p className="text-slate-600 text-[11px] mt-0.5 line-clamp-2 italic">
                        "{dup.description}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional attached photo */}
      {post.imageUrl && !imgFailed && (
        <div className="mt-3 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
          <img
            src={post.imageUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full max-h-96 object-cover"
          />
        </div>
      )}

      {/* Optional attached real local video */}
      {post.videoUrl && (() => {
        const parsed = parseReelMedia(post.videoUrl);
        if (!parsed) return null;
        return (
          <div className="mt-3 rounded-xl overflow-hidden border border-fuchsia-200 bg-black flex justify-center">
            <video
              src={parsed.url}
              poster={post.imageUrl || undefined}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[420px] object-contain"
            />
          </div>
        );
      })()}

      {/* Domain & Hashtag / Tagged Administration mentions underneath the post */}
      {(post.postDomain || post.taggedEntity) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {post.postDomain && (() => {
            const domainMeta = POST_DOMAIN_OPTIONS.find((d) => d.id === post.postDomain);
            if (!domainMeta) return null;
            return (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-800">
                {domainMeta.label[lang]}
              </span>
            );
          })()}
          {post.taggedEntity && (
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
              <Hash className="w-3.5 h-3.5 shrink-0" />
              <span>{post.taggedEntity}</span>
            </div>
          )}
        </div>
      )}

      {/* Location + Author line */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
        <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            {post.city}
            {post.neighborhood ? ` — ${post.neighborhood}` : ''}
          </span>
        </span>
        {post.address && (
          <>
            <span aria-hidden="true">·</span>
            <span>{post.address}</span>
          </>
        )}
        <span aria-hidden="true">·</span>
        <span>
          {t.postedBy} {post.authorName}
        </span>
      </div>

      {/* 4 Social Reactions: أعجبني 👍 | قلب ❤️ | أحزنني 😢 | أخافني 😱 */}
      <div className="pt-2.5 mt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => handleToggleReaction('like')}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            userReaction === 'like'
              ? 'bg-blue-600 text-white border-blue-700 shadow-xs scale-102'
              : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-200'
          }`}
          title={t.likeReaction}
        >
          <span className="text-sm">👍</span>
          <span>{t.likeReaction}</span>
          {counts.like > 0 && (
            <span
              className={`font-mono text-[11px] px-1.5 py-0.2 rounded-full ${
                userReaction === 'like' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.like}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleToggleReaction('love')}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            userReaction === 'love'
              ? 'bg-rose-600 text-white border-rose-700 shadow-xs scale-102'
              : 'bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200'
          }`}
          title={t.loveReaction}
        >
          <span className="text-sm">❤️</span>
          <span>{t.loveReaction}</span>
          {counts.love > 0 && (
            <span
              className={`font-mono text-[11px] px-1.5 py-0.2 rounded-full ${
                userReaction === 'love' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.love}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleToggleReaction('sad')}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            userReaction === 'sad'
              ? 'bg-amber-600 text-white border-amber-700 shadow-xs scale-102'
              : 'bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-700 border-slate-200'
          }`}
          title={t.sadReaction}
        >
          <span className="text-sm">😢</span>
          <span>{t.sadReaction}</span>
          {counts.sad > 0 && (
            <span
              className={`font-mono text-[11px] px-1.5 py-0.2 rounded-full ${
                userReaction === 'sad' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.sad}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleToggleReaction('scared')}
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            userReaction === 'scared'
              ? 'bg-purple-600 text-white border-purple-700 shadow-xs scale-102'
              : 'bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border-slate-200'
          }`}
          title={t.scaredReaction}
        >
          <span className="text-sm">😱</span>
          <span>{t.scaredReaction}</span>
          {counts.scared > 0 && (
            <span
              className={`font-mono text-[11px] px-1.5 py-0.2 rounded-full ${
                userReaction === 'scared' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {counts.scared}
            </span>
          )}
        </button>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
        <div className="flex flex-wrap items-center gap-2">
          {(() => {
            const channels = parseContactChannels(post);
            const showPhone = channels.has('phone') && Boolean(post.contactPhone);
            const showWhatsapp = channels.has('whatsapp') && Boolean(post.contactPhone);
            const showSms = channels.has('sms') && Boolean(post.contactPhone);
            const showEmail = channels.has('email') && Boolean(post.contactEmail);
            const showRelay = channels.has('relay') || (!showPhone && !showWhatsapp && !showSms && !showEmail);
            const contactCode = getPostContactCode(post);
            const waDigits = post.contactPhone
              ? formatWhatsAppDigits(post.contactPhone, post.country ?? '')
              : '';
            const cleanTel = post.contactPhone ? post.contactPhone.replace(/\s+/g, '') : '';
            const greeting =
              lang === 'ar'
                ? `مرحباً، أتواصل معك بخصوص [${contactCode}]: ${post.title}`
                : lang === 'en'
                  ? `Hello, regarding [${contactCode}]: ${post.title}`
                  : `Bonjour, au sujet de [${contactCode}] : ${post.title}`;
            const encodedGreeting = encodeURIComponent(greeting);

            return (
              <>
                {showRelay && onOpenContactRelay && (
                  <button
                    type="button"
                    onClick={() => onOpenContactRelay(post)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>
                      {lang === 'ar' ? 'تواصل' : lang === 'en' ? 'Contact' : 'Contacter'}
                    </span>
                    <span className="font-mono text-[10.5px] px-1 py-0.2 rounded bg-white/20">
                      {contactCode}
                    </span>
                  </button>
                )}

                {showWhatsapp && waDigits.length >= 8 && (
                  <a
                    href={`https://wa.me/${waDigits}?text=${encodedGreeting}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {showSms && (
                  <a
                    href={`sms:${cleanTel}?body=${encodedGreeting}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span>SMS</span>
                  </a>
                )}

                {showEmail && post.contactEmail && (
                  <a
                    href={`mailto:${post.contactEmail}?subject=${encodeURIComponent(
                      `[${contactCode}] ${post.title}`
                    )}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-violet-600 rounded-lg hover:bg-violet-700 transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'إيميل' : 'E-mail'}</span>
                  </a>
                )}

                {showPhone && (
                  <>
                    <a
                      href={`tel:${cleanTel}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-600 transition-colors whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.callButton}</span>
                      <span className="font-mono tabular-nums opacity-90">{post.contactPhone}</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? t.phoneCopied : t.copyPhone}</span>
                    </button>
                  </>
                )}
              </>
            );
          })()}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isAuthor && !confirmDelete && (
            <button
              type="button"
              onClick={() => onEdit(post)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.editButton}</span>
            </button>
          )}

          {(isAuthor || canDelete) && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                {isAuthor
                  ? t.deleteButton
                  : lang === 'ar'
                    ? 'حذف (إدارة)'
                    : lang === 'en'
                      ? 'Delete (mod)'
                      : 'Supprimer (mod.)'}
              </span>
            </button>
          )}

          {(isAuthor || canDelete) && confirmDelete && (
            <>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDelete(post.id);
                  } finally {
                    setDeleting(false);
                    setConfirmDelete(false);
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {t.confirmDelete}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                {t.cancelButton}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onReport(post)}
            title={t.reportButton}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
          >
            <Flag className="w-3 h-3" />
            <span>{t.reportButton}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
