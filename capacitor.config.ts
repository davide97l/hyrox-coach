import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hyroxpert.app',
  appName: 'HyXpert',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
