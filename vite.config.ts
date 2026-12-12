import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Pour GitHub Pages : VITE_BASE=/nom-du-depot/ npm run build
const base = process.env.VITE_BASE ?? '/';

/**
 * Politique de sécurité du contenu (balise meta, car GitHub Pages n'envoie pas d'en-têtes) : scripts de l'app seulement
 * (le script inline du thème est autorisé par son empreinte), réseau limité à la météo et aux tuiles de carte.
 */
function csp(): Plugin {
  return {
    name: 'mogeum-csp', apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inline = html.match(/<script>([\s\S]*?)<\/script>/);
        const hash = inline ? ` 'sha256-${createHash('sha256').update(inline[1]).digest('base64')}'` : '';
        const policy = [
          "default-src 'self'", `script-src 'self'${hash} 'wasm-unsafe-eval'`, "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https://tile.openstreetmap.org", "connect-src 'self' https://api.open-meteo.com https://nominatim.openstreetmap.org",
          "media-src 'self' blob:", "worker-src 'self' blob:", "font-src 'self' data:", "object-src 'none'", "base-uri 'none'", "form-action 'none'"
        ].join('; ');
        return html.replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      }
    }
  };
}

export default defineConfig({
  base,
  plugins: [
    preact(),
    csp(),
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
