import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Pour GitHub Pages : VITE_BASE=/nom-du-depot/ npm run build
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-white.svg', 'icon-black.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'MOGEUM',
        short_name: 'MOGEUM',
        description: 'Carnet café personnel : préparer, suivre, partager.',
        lang: 'fr',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#F4F3F8',
        theme_color: '#F4F3F8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-white.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-black.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,png}'],
        // Le moteur OCR (≈ 4 Mo par variante) n'est PAS préchargé : il est mis en cache au premier scan.
        globIgnores: ['ocr/**'],
        navigateFallback: 'index.html',
        runtimeCaching: [{ urlPattern: ({ url }: { url: URL }) => url.pathname.includes('/ocr/'), handler: 'CacheFirst', options: { cacheName: 'mogeum-ocr', expiration: { maxEntries: 8 } } }]
      }
    })
  ],
});
