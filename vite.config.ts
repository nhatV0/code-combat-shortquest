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
        name: 'Code Combat — Tháp Tân Thủ & ShortQuest',
        short_name: 'Code Combat',
        description: 'Tháp Tân Thủ 13 tầng Tin học 10 KNTT & Đấu trường ShortQuest Python 1v1',
        theme_color: '#0B0F17',
        background_color: '#0B0F17',
        display: 'standalone',
        icons: [
          {
            src: 'assets/ui/icon_tower.png',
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
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@codemirror') || id.includes('node_modules/@lezer')) {
            return 'codemirror';
          }
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
            return 'motion';
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react-vendor';
          }
          if (id.includes('src/data/tower/')) {
            return 'tower-curriculum';
          }
        },
      },
    },
  },
});
