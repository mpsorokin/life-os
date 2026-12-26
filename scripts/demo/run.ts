import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { SCENES, type Scene } from './scenes.ts';
import {
  concatMp4,
  emptyDir,
  encodeMp4,
  ensureServer,
  makePauseClip,
  NOW,
  preparePage,
  VIEW,
} from './stage.ts';

const OUT = join('flows', 'recordings');

export interface RecordOptions {
  scene?: string;
  headed?: boolean;
}

async function recordScene(
  browser: Browser,
  scene: Scene,
  url: string,
  tmp: string,
) {
  const dir = join(tmp, scene.id);
  await emptyDir(dir);
  const context = await browser.newContext({
    viewport: VIEW,
    isMobile: true,
    hasTouch: true,
    locale: 'en-GB',
    timezoneId: 'Europe/Moscow',
    colorScheme: 'light',
    serviceWorkers: 'block',
    recordVideo: { dir, size: VIEW },
  });
  const page = await context.newPage();
  const video = page.video();
  try {
    await preparePage(page, scene.title);
    await scene.run(page, url);
  } catch (error) {
    await context.close();
    throw error;
  }
  await context.close();
  const webm = await video?.path();
  if (!webm) throw new Error(`No video for ${scene.id}`);
  const mp4 = join(OUT, scene.file);
  await encodeMp4(webm, mp4);
  await rm(webm, { force: true });
  return mp4;
}

async function joinDemo(files: string[], tmp: string) {
  const pause = join(tmp, 'pause.mp4');
  await makePauseClip(pause);
  const parts: string[] = [];
  for (const [index, file] of files.entries()) {
    if (index > 0) parts.push(pause);
    parts.push(file);
  }
  await concatMp4(parts, join(OUT, 'demo.mp4'));
}

export async function recordDemo({ scene, headed }: RecordOptions) {
  const chosen = scene ? SCENES.filter((item) => item.id === scene) : SCENES;
  if (chosen.length === 0)
    throw new Error(
      `Unknown scene “${scene}”. Use ${SCENES.map(({ id }) => id).join(', ')}.`,
    );

  await mkdir(OUT, { recursive: true });
  const tmp = join(OUT, '.tmp');
  await emptyDir(tmp);
  const server = await ensureServer();
  const browser = await chromium.launch({ headless: !headed });
  const written: string[] = [];
  try {
    const warm = await browser.newContext({
      viewport: VIEW,
      isMobile: true,
      hasTouch: true,
      locale: 'en-GB',
      timezoneId: 'Europe/Moscow',
      serviceWorkers: 'block',
    });
    const first = await warm.newPage();
    await first.clock.setFixedTime(NOW);
    await first.goto(server.url);
    await first.getByRole('heading', { level: 1 }).waitFor();
    await warm.close();
    for (const item of chosen) {
      process.stdout.write(`Recording ${item.id}…\n`);
      written.push(await recordScene(browser, item, server.url, tmp));
    }
    if (!scene) await joinDemo(written, tmp);
  } finally {
    await browser.close();
    await server.stop();
  }
  return written;
}
