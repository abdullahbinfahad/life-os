// Native (Android) integration for the Capacitor app build. This file is only
// loaded in the `app` build (guarded by import.meta.env.VITE_NATIVE), so the web
// and Cloudflare builds never bundle Capacitor.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { supabase } from './supabase';

export async function initNative() {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add('is-native');

  // Dark status bar that blends with the app's top bar.
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0b0d12' });
  } catch { /* status bar not available */ }

  // Google sign-in returns here via the lifeos:// deep link. Finish the PKCE
  // exchange so the app is logged in, and close the sign-in tab.
  App.addListener('appUrlOpen', async ({ url }) => {
    if (!url || !url.startsWith('lifeos://auth')) return;
    try { const { Browser } = await import('@capacitor/browser'); await Browser.close(); } catch { /* no tab open */ }
    try {
      const parsed = new URL(url);
      const code = parsed.searchParams.get('code');
      if (code && supabase) await supabase.auth.exchangeCodeForSession(code);
    } catch { /* ignore malformed callback */ }
  });

  // Android hardware back button: step back through in-app history, and only
  // leave the app from the home screen.
  App.addListener('backButton', ({ canGoBack }) => {
    const hash = window.location.hash.replace(/^#/, '');
    const atRoot = hash === '' || hash === '/' || hash === '/today';
    if (canGoBack && !atRoot) window.history.back();
    else void App.exitApp();
  });

  // Notifications: ask permission, then pre-schedule upcoming reminders as OS
  // alarms so they fire even when the app is closed. Reschedule when data changes.
  try {
    const [{ ensureNativeNotifyPermission, scheduleNativeReminders }, { LocalNotifications }, { useStore }] = await Promise.all([
      import('./nativeNotify'),
      import('@capacitor/local-notifications'),
      import('./store'),
    ]);

    // Tapping a notification opens its in-app route.
    try {
      await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
        const route = (event.notification.extra as { url?: string } | undefined)?.url;
        if (route) window.location.hash = `#${route}`;
      });
    } catch { /* listener unavailable */ }

    await ensureNativeNotifyPermission();
    const reschedule = () => { void scheduleNativeReminders(useStore.getState()); };
    reschedule();
    let timer: number | undefined;
    useStore.subscribe(() => { if (timer) window.clearTimeout(timer); timer = window.setTimeout(reschedule, 1500); });
    App.addListener('resume', reschedule);
  } catch { /* notifications are best-effort */ }

  // Hide the splash once the interface has painted.
  requestAnimationFrame(() => { window.setTimeout(() => { void SplashScreen.hide().catch(() => undefined); }, 150); });
}
