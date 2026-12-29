import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const ACTIVE_SW_CACHE_PREFIX = 'push-up-duel-v2';

// Safely purge only outdated Service Worker precaches from older versions (e.g. REP LEGENDS)
// without touching localStorage, IndexedDB, or any user workout/account data.
if (typeof window !== 'undefined') {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const reg of registrations) {
          const scriptUrl =
            reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
          if (import.meta.env.DEV && scriptUrl.includes('dev-sw.js')) {
            void reg.unregister();
          } else {
            void reg.update();
          }
        }
      })
      .catch(() => {
        // ignore SW cleanup errors
      });

    // Reload once if a brand-new SW takes control so stale cached UI never stays open
    let reloadedForSw = false;
    try {
      reloadedForSw = window.sessionStorage.getItem('pushupduel_sw_reloaded_v2') === '1';
    } catch {
      reloadedForSw = false;
    }
    if (!import.meta.env.DEV && !reloadedForSw) {
      let hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController) {
          hadController = true;
          return;
        }
        try {
          if (window.sessionStorage.getItem('pushupduel_sw_reloaded_v2') === '1') return;
          window.sessionStorage.setItem('pushupduel_sw_reloaded_v2', '1');
        } catch {
          return;
        }
        window.location.reload();
      });
    }
  }

  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => {
        for (const key of keys) {
          const isStalePrecache =
            key.includes('workbox-precache') && !key.includes(ACTIVE_SW_CACHE_PREFIX);
          const isLegacyHtmlCache = key.startsWith('html-cache') || key === 'rep-legends-cache';
          if (isStalePrecache || isLegacyHtmlCache || (import.meta.env.DEV && key.includes('workbox-precache'))) {
            void caches.delete(key);
          }
        }
      })
      .catch(() => {
        // ignore cache cleanup errors
      });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
