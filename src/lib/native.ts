// Native (Android) integration for the Capacitor app build. This file is only
// loaded in the `app` build (guarded by import.meta.env.VITE_NATIVE), so the web
// and Cloudflare builds never bundle Capacitor.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export async function initNative() {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add('is-native');

  // Dark status bar that blends with the app's top bar.
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0b0d12' });
  } catch { /* status bar not available */ }

  // Android hardware back button: step back through in-app history, and only
  // leave the app from the home screen.
  App.addListener('backButton', ({ canGoBack }) => {
    const hash = window.location.hash.replace(/^#/, '');
    const atRoot = hash === '' || hash === '/' || hash === '/today';
    if (canGoBack && !atRoot) window.history.back();
    else void App.exitApp();
  });

  // Hide the splash once the interface has painted.
  requestAnimationFrame(() => { window.setTimeout(() => { void SplashScreen.hide().catch(() => undefined); }, 150); });
}
