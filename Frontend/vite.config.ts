import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // The user decides when to update. See src/app/updates.ts, which registers it.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/',
        name: 'Finance App',
        short_name: 'Finance',
        description: 'Your expenses and savings, day by day.',
        lang: 'en',
        start_url: '/',
        display: 'standalone',
        // `bg` of the light theme. A manifest can't follow the theme, and the app
        // sets its own colour as soon as it runs.
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Also serves the page that was open while it installed.
        clientsClaim: true,
        // Only the app's own files. Answers of the API are never stored.
        globPatterns: ['**/*.{html,js,css,svg,woff2}'],
        // Otherwise signing in with Google would open the app instead.
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: { '@': `${import.meta.dirname}/src` },
  },
  server: {
    // The backend only accepts this origin (its FRONTEND_URL).
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    restoreMocks: true,
    // The first test of a file also loads the code, which is slow on a busy machine.
    testTimeout: 30_000,
    // More than this takes as long in total, and brings single tests near the limit.
    maxWorkers: 4,
  },
});
