import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { minimal2023Preset } from '@vite-pwa/assets-generator/config';
import { contentPolicy } from './scripts/contentPolicy.ts';

// Shown in the settings, About; the post-commit hook bumps it.
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  version: string;
};

// The icon background is full-bleed and the drawing sits in the safe zone,
// so Android and iOS need no extra padding.
const opaque = { padding: 0, resizeOptions: { background: '#b8432b' } };
const iconPreset = {
  ...minimal2023Preset,
  maskable: { ...minimal2023Preset.maskable, ...opaque },
  apple: { ...minimal2023Preset.apple, ...opaque },
};

// Manifest URLs are relative: the site lives in a GitHub Pages subfolder.
// `npm run pwa-images` makes the shortcut icons and screenshots.
const shortcut = (name: string, path: string, icon: string) => ({
  name,
  url: path,
  icons: [
    { src: `shortcuts/${icon}.png`, sizes: '192x192', type: 'image/png' },
  ],
});
const screenshot = (
  name: string,
  form_factor: 'narrow' | 'wide',
  label: string,
) => ({
  src: `screenshots/${name}-${form_factor}.jpg`,
  sizes: form_factor === 'narrow' ? '780x1688' : '1440x1000',
  type: 'image/jpeg',
  form_factor,
  label,
});

export default defineConfig({
  plugins: [
    react(),
    // React Compiler caches components: no manual memo or useCallback. It passes over what
    // it cannot compile without a word, so `npm run lint:compiler` looks for that. It needs
    // Babel 7: with 8 it gives up on default values in destructuring.
    babel({ presets: [reactCompilerPreset()] }),
    contentPolicy(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // registered in src/app/main.tsx
      pwaAssets: {
        image: 'public/icon.svg',
        preset: iconPreset,
        injectThemeColor: false,
      },
      manifest: {
        name: 'Planner 2027',
        short_name: 'Planner',
        description: 'A personal planner for 2027',
        lang: 'en',
        categories: ['productivity', 'lifestyle'],
        // No id: it resolves from the domain root, so './' would clash with other sites
        // on the same github.io. The default is start_url, that is /life-os/.
        display: 'standalone',
        theme_color: '#eee3dd',
        background_color: '#f8f3f0',
        // The long-press menu of the icon
        shortcuts: [
          shortcut('Planner', 'planner', 'planner'),
          shortcut('Habits', 'lifestyle/habits', 'habits'),
          shortcut('Gym', 'gym', 'gym'),
        ],
        // Chrome's install dialog. The service worker does not cache the screenshots.
        screenshots: [
          screenshot(
            'today',
            'narrow',
            'Today: the plan and the habits of the day',
          ),
          screenshot('planner', 'narrow', 'Week: tasks by day'),
          screenshot('roadmaps', 'narrow', 'Roadmap of skills'),
          screenshot(
            'today',
            'wide',
            'Today: the plan and the habits of the day',
          ),
          screenshot('planner', 'wide', 'Week: tasks by day'),
        ],
      },
      workbox: {
        // What a press on a notification does
        importScripts: ['notifications-sw.js'],
        // The open page is under service worker control at once,
        // so it works offline right after the first visit.
        clientsClaim: true,
        // Fonts: Cyrillic and Latin only.
        // No webmanifest: the plugin adds it itself, and a duplicate breaks the install.
        globPatterns: [
          '**/*.{js,css,html,svg,png,webp,ico}',
          '**/*-{cyrillic,latin}-*.woff2',
        ],
      },
    }),
  ],
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        // React rarely changes: in its own chunk it is not downloaded again with every version.
        codeSplitting: {
          groups: [
            {
              name: 'vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/shared/lib/test/setup.ts'],
  },
});
