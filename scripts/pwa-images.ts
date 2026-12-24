// Картинки для манифеста (vite.config.ts): снимки для окна установки и значки ярлыков.
// Запуск: `npm run build && npm run pwa-images`, результат в public/ закоммитить.
// На снимках встроенный пример, личных данных в них нет.
import { chromium } from '@playwright/test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { preview, runnerImport } from 'vite';

const PORT = 4174;
const NOW = new Date('2027-01-13T10:30:00');

// Имя файла и адрес раздела → значок из меню
const SHORTCUTS = { week: 'calendar-days', habits: 'repeat', gym: 'dumbbell' };

const { module: icons } = await runnerImport<{
  ICONS: Record<string, ReactNode>;
}>('./src/shared/ui/iconPaths.tsx');

const server = await preview({ preview: { port: PORT, strictPort: true } });
const browser = await chromium.launch();

async function screenshots(
  form: 'narrow' | 'wide',
  viewport: { width: number; height: number },
  deviceScaleFactor: number,
  names: string[],
) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
    colorScheme: 'light',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    locale: 'ru-RU',
  });
  await page.clock.setFixedTime(NOW);
  for (const name of names) {
    const path = name === 'today' ? '' : name;
    await page.goto(`http://localhost:${PORT}/${path}`);
    await page.locator('h1').waitFor();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({
      path: `public/screenshots/${name}-${form}.jpg`,
      type: 'jpeg',
      quality: 85,
    });
  }
  await page.close();
}

// Android обрезает значок до круга, поэтому рисунок держим в середине.
async function shortcutIcons() {
  const page = await browser.newPage({ viewport: { width: 192, height: 192 } });
  for (const [name, icon] of Object.entries(SHORTCUTS)) {
    const paths = renderToStaticMarkup(icons.ICONS[icon]);
    await page.setContent(`<body style="margin:0">
      <svg width="192" height="192" viewBox="-12 -12 48 48" style="display:block"
        fill="none" stroke="#fff" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round">
        <rect x="-12" y="-12" width="48" height="48" fill="#b8432b" stroke="none"/>
        ${paths}
      </svg>`);
    await page.screenshot({ path: `public/shortcuts/${name}.png` });
  }
  await page.close();
}

try {
  await screenshots('narrow', { width: 390, height: 844 }, 2, [
    'today',
    'week',
    'tree',
  ]);
  await screenshots('wide', { width: 1440, height: 1000 }, 1, [
    'today',
    'week',
  ]);
  await shortcutIcons();
} finally {
  await browser.close();
  await server.close();
}
