import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.brickandball.game',
  appName: 'Brick and Ball',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
