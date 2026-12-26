import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  MapPin,
  Phone,
  Play,
  X,
} from 'lucide-react';
import type { Language, LocalPost } from '../types';
import type { Translations } from '../data/i18n';
import { parseReelMedia } from '../utils/reelMedia';

interface ReelsStripAndPlayerProps {
  t: Translations;
  lang: Language;
  reels: LocalPost[];
  isDedicatedView: boolean;
  onOpenReelsSection?: () => void;
}

export function ReelsStripAndPlayer({
  t,
  lang,
  reels,
  isDedicatedView,
  onOpenReelsSection,
}: ReelsStripAndPlayerProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeReel = activeIndex !== null ? reels[activeIndex] ?? null : null;
  const activeParsed = activeReel ? parseReelMedia(activeReel.videoUrl) : null;

  if (!isDedicatedView && reels.length === 0) {
    return null;
  }

  return (
    <section
      className="bg-gradient-to-br from-fuchsia-50 via-white to-rose-50 border-2 border-fuchsia-300 rounded-xl p-3 space-y-2.5 shadow-xs"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenReelsSection?.()}
          className="inline-flex items-center gap-2 text-start group cursor-pointer"
        >
          <span className="w-7 h-7 rounded-lg bg-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Film className="w-4 h-4" />
          </span>
          <span className="text-xs sm:text-sm font-bold text-fuchsia-950 group-hover:text-fuchsia-700 transition-colors">
            {t.reelStripTitle}
          </span>
          <span className="px-1.5 py-0.5 rounded-full bg-fuchsia-100 text-fuchsia-800 text-[10px] font-bold font-mono tabular-nums">
            {reels.length}
          </span>
        </button>
      </div>

      {reels.length === 0 ? (
        <div className="rounded-lg border border-dashed border-fuchsia-300 bg-white/80 p-4 text-center space-y-1">
          <p className="text-xs text-slate-600">{t.reelEmptyHint}</p>
          <p className="text-[11px] text-fuchsia-700 font-medium">
            {lang === 'ar'
              ? 'لنشر فيديو جديد، افتح خانة «نشر» ثم اختر «نشر فيديو».'
              : lang === 'en'
                ? 'To post a video, open "Publish" and choose "Publish Video".'
                : 'Pour publier une vidéo, ouvrez « Publier » puis « Publier une vidéo ».'}
          </p>
        </div>
      ) : (
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {reels.map((item, idx) => {
            const parsed = parseReelMedia(item.videoUrl);
            const coverSrc = item.imageUrl || '';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="group relative w-32 sm:w-36 aspect-[9/16] rounded-xl overflow-hidden border border-fuchsia-200 bg-slate-900 shrink-0 text-start shadow-xs hover:ring-2 hover:ring-fuchsia-500 transition-all cursor-pointer"
              >
                {coverSrc ? (
                  <img
                    src={coverSrc}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : parsed?.kind === 'video' ? (
                  <video
                    src={parsed.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-700 via-rose-600 to-slate-900" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />

                <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-black/55 text-white text-[9.5px] font-bold truncate max-w-[75%]">
                    {parsed?.providerLabel || 'VIDEO'}
                  </span>
                  <span className="w-6 h-6 rounded-full bg-white/90 text-fuchsia-700 flex items-center justify-center shrink-0 shadow">
                    <Play className="w-3 h-3 fill-current" />
                  </span>
                </div>

                <div className="absolute bottom-2 inset-x-2 space-y-0.5">
                  <p className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                    {item.title}
                  </p>
                  <p className="text-[10px] text-white/80 truncate flex items-center gap-0.5">
                    <MapPin className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{item.city}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Vertical Reel Player Modal */}
      {activeReel && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeReel.title}
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-md max-h-[92dvh] bg-slate-950 text-white rounded-2xl border border-white/15 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top bar */}
            <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-900/90 border-b border-white/10">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{activeReel.title}</p>
                <p className="text-[10.5px] text-slate-300 truncate">
                  {activeReel.authorName} · {activeReel.city}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {reels.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((activeIndex - 1 + reels.length) % reels.length)
                      }
                      aria-label={t.reelPrev}
                      title={t.reelPrev}
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((activeIndex + 1) % reels.length)}
                      aria-label={t.reelNext}
                      title={t.reelNext}
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label={t.closeForm}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Player surface */}
            <div className="relative bg-black flex items-center justify-center aspect-[9/16] max-h-[64dvh] w-full">
              {activeParsed?.kind === 'video' ? (
                <video
                  key={activeReel.id}
                  src={activeParsed.url}
                  poster={activeReel.imageUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  loop
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="p-5 text-center text-xs text-slate-300">
                  {t.reelInvalidUrl}
                </div>
              )}
            </div>

            {/* Footer info & actions */}
            <div className="shrink-0 p-3 bg-slate-900 space-y-2 border-t border-white/10">
              <p className="text-xs text-slate-200 line-clamp-2">{activeReel.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {activeReel.contactPhone && (
                  <a
                    href={`tel:${activeReel.contactPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t.callButton}</span>
                  </a>
                )}
                <span className="px-2 py-1 rounded-md bg-white/10 text-emerald-300 text-[10.5px] font-bold">
                  📍 {activeReel.city}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
