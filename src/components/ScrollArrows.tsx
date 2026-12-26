import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Language } from '../types';

interface ScrollArrowsProps {
  lang: Language;
}

const LABELS: Record<Language, { up: string; down: string }> = {
  ar: { up: 'الصعود للأعلى', down: 'النزول للأسفل' },
  fr: { up: 'Monter en haut', down: 'Descendre en bas' },
  en: { up: 'Scroll to top', down: 'Scroll to bottom' },
};

export function ScrollArrows({ lang }: ScrollArrowsProps) {
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);

  useEffect(() => {
    const updatePosition = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setAtTop(scrollY <= 12);
      setAtBottom(maxScroll <= 12 || scrollY >= maxScroll - 12);
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition, { passive: true });
    return () => {
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
    };
  }, []);

  const labels = LABELS[lang];

  const handleScrollUp = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollDown = () => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth',
    });
  };

  return (
    <div
      className="fixed bottom-4 end-3 sm:end-5 z-40 flex flex-col gap-1.5"
      aria-label={`${labels.up} / ${labels.down}`}
    >
      <button
        type="button"
        onClick={handleScrollUp}
        title={labels.up}
        aria-label={labels.up}
        className={`w-10 h-10 rounded-full border shadow-sm flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs ${
          atTop
            ? 'bg-white/75 border-slate-200 text-slate-400 hover:bg-white hover:text-slate-800 hover:border-slate-300'
            : 'bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={handleScrollDown}
        title={labels.down}
        aria-label={labels.down}
        className={`w-10 h-10 rounded-full border shadow-sm flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs ${
          atBottom
            ? 'bg-white/75 border-slate-200 text-slate-400 hover:bg-white hover:text-slate-800 hover:border-slate-300'
            : 'bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900'
        }`}
      >
        <ArrowDown className="w-4 h-4" />
      </button>
    </div>
  );
}
