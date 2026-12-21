import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.solomon72.lemegeton',
  appName: 'Solomon 72',
  webDir: 'dist',
  backgroundColor: '#0E0E11',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
  android: {
    backgroundColor: '#0E0E11',
    allowMixedContent: false,
    captureInput: true,
  },
  ios: {
    backgroundColor: '#0E0E11',
    contentInset: 'always',
    limitsNavigationsToAppBoundDomains: false,
  },
};

export default config;
