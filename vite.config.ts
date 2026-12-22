import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { contenu } from './outils/contenu.ts';

const lire = (chemin: string) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const { version } = lire('./package.json');
const { version: pyodide } = lire('./node_modules/pyodide/package.json');

export default defineConfig({
  // Adresse du site sur GitHub Pages : https://<compte>.github.io/pyquest/
  base: process.env.PYQUEST_BASE ?? '/pyquest/',
  define: {
    __VERSION_APP__: JSON.stringify(version),
    __VERSION_PYODIDE__: JSON.stringify(pyodide),
  },
  worker: { format: 'es' },
  build: { target: 'es2023', assetsInlineLimit: 0 },
  plugins: [
    contenu(),
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'PyQuest',
        short_name: 'PyQuest',
        description: "Apprendre Python, les maths et l'IA, étage par étage",
        lang: 'fr',
        display: 'standalone',
        orientation: 'any',
        background_color: '#E9EFEE',
        theme_color: '#14323A',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-masque-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // L'app, les leçons et les polices sont mises en cache dès l'installation.
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}', 'pyodide/*/manifeste.json'],
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Python et ses bibliothèques : gardés à la demande, voir src/horsligne/cache.ts.
            urlPattern: ({ url }) => /\/pyodide\/v[\d.]+\/(?!manifeste)/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: `pyquest-python-${pyodide}`,
              cacheableResponse: { statuses: [200] },
              matchOptions: { ignoreVary: true },
            },
          },
        ],
      },
    }),
  ],
});
