import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Показана внизу «Сегодня»; номер повышает хук post-commit.
const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as {
  version: string;
};

// Фон иконки залит до краёв, а рисунок лежит в безопасной зоне,
// поэтому дополнительные поля для Android и iOS не нужны.
const opaque = { padding: 0, resizeOptions: { background: '#b8432b' } };
const iconPreset = {
  ...minimal2023Preset,
  maskable: { ...minimal2023Preset.maskable, ...opaque },
  apple: { ...minimal2023Preset.apple, ...opaque },
};

// Адреса в манифесте относительные: сайт лежит в подпапке GitHub Pages.
// Картинки ярлыков и снимки делает `npm run pwa-images`.
const shortcut = (name: string, path: string) => ({
  name,
  url: path,
  icons: [
    { src: `shortcuts/${path}.png`, sizes: '192x192', type: 'image/png' },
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
    // React Compiler сам кеширует компоненты: memo и useCallback вручную не пишем.
    babel({ presets: [reactCompilerPreset()] }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // регистрируем в src/app/main.tsx
      pwaAssets: {
        image: 'public/icon.svg',
        preset: iconPreset,
        injectThemeColor: false,
      },
      manifest: {
        name: 'Планер 2027',
        short_name: 'Планер',
        description: 'Личный планер на 2027 год',
        lang: 'ru',
        categories: ['productivity', 'lifestyle'],
        // Без id: он считается от корня домена, и './' совпал бы с другими сайтами
        // на том же github.io. По умолчанию это start_url, то есть /life-os/.
        display: 'standalone',
        theme_color: '#eee3dd',
        background_color: '#f8f3f0',
        // Меню по долгому нажатию на иконку
        shortcuts: [
          shortcut('Неделя', 'week'),
          shortcut('Привычки', 'habits'),
          shortcut('Зал', 'gym'),
        ],
        // Окно установки в Chrome. В кеш service worker снимки не попадают.
        screenshots: [
          screenshot('today', 'narrow', 'Сегодня: план и привычки на день'),
          screenshot('week', 'narrow', 'Неделя: дела по дням'),
          screenshot('tree', 'narrow', 'Дерево навыков'),
          screenshot('today', 'wide', 'Сегодня: план и привычки на день'),
          screenshot('week', 'wide', 'Неделя: дела по дням'),
        ],
      },
      workbox: {
        // Открытая страница сразу под управлением service worker,
        // поэтому работает без сети уже после первого захода.
        clientsClaim: true,
        // Шрифты: только кириллица и латиница.
        // Без webmanifest: плагин добавляет его сам, а повтор ломает установку.
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico}',
          '**/*-{cyrillic,latin}-*.woff2',
        ],
      },
    }),
  ],
  define: { __APP_VERSION__: JSON.stringify(version) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Иначе dev-сервер разбирает и HTML прототипа в reference/.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    rollupOptions: {
      output: {
        // React меняется редко: в своём файле он не скачивается заново с каждой версией.
        manualChunks: (id) =>
          /[\\/]node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(
            id,
          )
            ? 'vendor'
            : undefined,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/shared/lib/test/setup.ts'],
  },
});
