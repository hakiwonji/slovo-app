import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';

// SINGLE=1 → один HTML-файл (для публікації як artifact). Інакше — звичайна PWA-збірка.
const single = process.env.SINGLE === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    single
      ? viteSingleFile()
      : VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['icon.svg'],
          manifest: {
            name: 'Слово — англійська лексика',
            short_name: 'Слово',
            description: 'Інтервальне повторення англійських слів з українським перекладом',
            lang: 'uk',
            theme_color: '#2f5d50',
            background_color: '#f6f7f4',
            display: 'standalone',
            start_url: './',
            icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,woff2}'],
            runtimeCaching: [
              {
                urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
                handler: 'CacheFirst',
                options: { cacheName: 'fonts', expiration: { maxEntries: 20 } },
              },
              {
                urlPattern: /^https:\/\/api\.dictionaryapi\.dev\/.*/,
                handler: 'NetworkFirst',
                options: { cacheName: 'dictionary', expiration: { maxEntries: 500 } },
              },
            ],
          },
        }),
  ],
  test: { environment: 'node', setupFiles: ['fake-indexeddb/auto'] },
} as any);
