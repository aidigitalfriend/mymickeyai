import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ai.mymickey.app',
  appName: 'My Mickey AI',
  webDir: 'capacitor-www',
  backgroundColor: '#050507',
  server: {
    url: 'https://mymickey.ai/mint',
    cleartext: false,
    androidScheme: 'https',
    errorPath: 'offline.html',
    allowNavigation: ['mymickey.ai', '*.mymickey.ai'],
  },
  android: {
    backgroundColor: '#050507',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#050507',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#050507',
      overlaysWebView: false,
    },
  },
};

export default config;
