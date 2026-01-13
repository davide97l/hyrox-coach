import type { CapacitorConfig } from '@capacitor/cli'

const devServerUrl = process.env.CAP_DEV_SERVER_URL
const isDev = Boolean(devServerUrl)

const config: CapacitorConfig = {
  appId: 'com.hyroxpert.app',
  appName: 'HyXpert',
  webDir: 'dist',

  ...(isDev
    ? {
        server: {
          url: devServerUrl,
          cleartext: true,
          androidScheme: 'https'
        }
      }
    : {
        server: {
          androidScheme: 'https'
        }
      })
}

export default config