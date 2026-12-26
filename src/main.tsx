import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const reg of registrations) {
        void reg.unregister();
      }
    })
    .catch(() => {
      // Ignore service worker cleanup errors
    });
}
if (typeof window !== 'undefined' && 'caches' in window) {
  caches
    .keys()
    .then((keys) => {
      for (const key of keys) {
        void caches.delete(key);
      }
    })
    .catch(() => {
      // Ignore cache cleanup errors
    });
}

createRoot(document.getElementById('root')!).render(<App />);
