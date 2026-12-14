import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Code Combat — ShortQuest',
        short_name: 'ShortQuest',
        description: 'Đấu trường đua tốc độ thuật toán 1v1 tối giản',
        theme_color: '#0B0F17',
        background_color: '#0B0F17',
        display: 'standalone',
        icons: [
          {
            src: 'assets/ui/icon_combo.png',
            sizes: '113x128',
            type: 'image/png'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,json,woff2}'],
        globIgnores: ['**/ref/**'],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        ignoreURLParametersMatching: [/^v$/]
      }
    })
  ],
  worker: {
    format: 'es'
  }
});
