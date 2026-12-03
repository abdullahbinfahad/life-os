import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './lib/themes.css';
import './styles/motion.css';
import { initAuth } from './lib/auth';
import { reloadForNewVersion } from './lib/chunkRecovery';

document.documentElement.classList.add('js-enabled');
(window as Window & { __lifeosBooted?: boolean }).__lifeosBooted = true;
// Vite reports a page file that vanished after an update; reload once for the new version.
window.addEventListener('vite:preloadError', (event) => { if (navigator.onLine !== false && reloadForNewVersion()) event.preventDefault(); });
initAuth();

// Native (Android) shell: only present in the app build.
if (import.meta.env.VITE_NATIVE) void import('./lib/native').then((m) => m.initNative()).catch(() => undefined);

if ('serviceWorker' in navigator && import.meta.env.PROD && !import.meta.env.VITE_NATIVE) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch((error) => {
      console.warn('Offline app-shell caching is unavailable in this browser.', error);
    });
  }, { once: true });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
