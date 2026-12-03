import type { CapacitorConfig } from '@capacitor/cli';

// Life OS Android app. The built web app (dist-app) is bundled into the APK, so
// it opens instantly and works offline; data syncs with the same Supabase
// project as the website, so accounts and content are shared across both.
const config: CapacitorConfig = {
  appId: 'com.abdullahbinfahad.lifeos',
  appName: 'Life OS',
  webDir: 'dist-app',
  backgroundColor: '#0b0d12',
  android: {
    backgroundColor: '#0b0d12',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#0b0d12',
      showSpinner: false,
      androidSplashResourceName: 'splash',
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0b0d12',
    },
    Keyboard: {
      resizeOnFullScreen: true,
    },
  },
};

export default config;
