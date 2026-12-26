import { WifiOff } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  const label =
    lang === 'ar'
      ? 'وضع بدون إنترنت — يتم عرض البيانات المحفوظة'
      : lang === 'en'
        ? 'Offline mode — showing cached content'
        : 'Mode hors ligne — contenu en cache';

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full bg-amber-600 text-white text-xs font-bold shadow-lg flex items-center gap-1.5 whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
}
