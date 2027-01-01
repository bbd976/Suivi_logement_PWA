
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/Suivi_logement_PWA/',

  plugins: [
    react(),

    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],

      manifest: {
        name: 'Suivi logement',
        short_name: 'Suivi logement',
        description: 'Gestion et suivi de vos logements locatifs',
        theme_color: '#f5f8fc',
        background_color: '#f5f8fc',
        display: 'standalone',
        start_url: '/Suivi_logement_PWA/',
        scope: '/Suivi_logement_PWA/',

        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
})
