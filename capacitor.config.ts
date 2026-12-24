import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cherif.dzdrive',
  appName: 'DZ DRIVE',
  webDir: 'dist',
  backgroundColor: '#0b1218',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0b1218',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
