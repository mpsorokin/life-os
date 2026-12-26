import { spawn } from 'node:child_process';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import type { Locator, Page } from '@playwright/test';

// The Thursday of the built-in example, as in e2e/fixtures.ts
export const NOW = new Date('2026-12-24T14:10:00+03:00');
export const VIEW = { width: 390, height: 844 } as const;
export const PAUSE_MS = 1100;

export async function preparePage(page: Page, title: string) {
  await page.addInitScript((text: string) => {
    const mount = () => {
      if (!document.documentElement) return;
      if (!document.getElementById('demo-tap')) {
        const tap = document.createElement('div');
        tap.id = 'demo-tap';
        tap.style.cssText =
          'position:fixed;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:rgba(184,67,43,.45);border:2px solid #b8432b;pointer-events:none;z-index:99999;opacity:0;transform:scale(.6);transition:opacity .12s,transform .12s';
        document.documentElement.append(tap);
      }
      if (
        !sessionStorage.getItem('demo-title-done') &&
        !document.getElementById('demo-title')
      ) {
        const card = document.createElement('div');
        card.id = 'demo-title';
        card.textContent = text;
        card.style.cssText =
          'position:fixed;inset:0;display:grid;place-items:center;background:rgba(43,33,29,.88);color:#fff;z-index:100000;font:620 22px/1.3 Onest,sans-serif;text-align:center;padding:24px';
        document.documentElement.append(card);
      }
    };
    mount();
    document.addEventListener('DOMContentLoaded', mount);
  }, title);
  await page.clock.setFixedTime(NOW);
}

export const pause = (page: Page, ms = PAUSE_MS) => page.waitForTimeout(ms);

export const hold = (page: Page, ms = 2800) => pause(page, ms);

export async function hideTitle(page: Page, title: string) {
  await page.evaluate((text) => {
    let card = document.getElementById('demo-title');
    if (!card) {
      card = document.createElement('div');
      card.id = 'demo-title';
      document.documentElement.append(card);
    }
    card.textContent = text;
    card.style.cssText =
      'position:fixed;inset:0;display:grid;place-items:center;background:rgba(43,33,29,.88);color:#fff;z-index:100000;font:620 22px/1.3 Onest,sans-serif;text-align:center;padding:24px';
  }, title);
  await pause(page, 1200);
  await page.evaluate(() => {
    try {
      sessionStorage.setItem('demo-title-done', '1');
    } catch {
      /* The first blank page may block storage. */
    }
    document.getElementById('demo-title')?.remove();
  });
  await pause(page, 400);
}

async function markTap(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error('The tap target is not on the screen');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ({ x: left, y: top }) => {
      const tap = document.getElementById('demo-tap');
      if (!tap) return;
      tap.style.left = `${left}px`;
      tap.style.top = `${top}px`;
      tap.style.opacity = '1';
      tap.style.transform = 'scale(1)';
    },
    { x, y },
  );
  await pause(page, 220);
}

async function hideTap(page: Page) {
  await page.evaluate(() => {
    const tap = document.getElementById('demo-tap');
    if (!tap) return;
    tap.style.opacity = '0';
    tap.style.transform = 'scale(.6)';
  });
}

export async function tap(page: Page, target: Locator) {
  await target.waitFor({ state: 'visible' });
  await markTap(page, target);
  await target.tap();
  await hideTap(page);
  await pause(page);
}

export async function typeSlowly(page: Page, target: Locator, text: string) {
  await tap(page, target);
  await target.pressSequentially(text, { delay: 70 });
  await pause(page);
}

export async function show(page: Page, target: Locator) {
  await target.waitFor({ state: 'visible' });
  await target.scrollIntoViewIfNeeded();
  await pause(page);
}

export function run(
  command: string,
  args: string[],
  options: { cwd?: string } = {},
) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else
        reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
    });
  });
}

function stopChild(child: ReturnType<typeof spawn>) {
  return new Promise<void>((resolve) => {
    if (child.exitCode !== null) {
      resolve();
      return;
    }
    child.once('exit', () => resolve());
    if (process.platform === 'win32' && child.pid)
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f']);
    else child.kill();
  });
}

export async function encodeMp4(webm: string, mp4: string) {
  const next = `${mp4}.next.mp4`;
  await run('ffmpeg', [
    '-y',
    '-i',
    webm,
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    next,
  ]);
  await rm(mp4, { force: true });
  await rename(next, mp4);
}

export async function makePauseClip(path: string, seconds = 0.6) {
  await run('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    `color=c=0xeee3dd:s=${VIEW.width}x${VIEW.height}:d=${seconds}:r=25`,
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    path,
  ]);
}

export async function concatMp4(files: string[], out: string) {
  const list = `${out}.concat.txt`;
  const body = files
    .map((file) => `file '${resolve(file).replaceAll('\\', '/')}'`)
    .join('\n');
  await writeFile(list, `${body}\n`);
  const next = `${out}.next.mp4`;
  await run('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    list,
    '-c',
    'copy',
    next,
  ]);
  await rm(out, { force: true });
  await rename(next, out);
  await rm(list, { force: true });
}

const reachable = async (url: string) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
};

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('No free port'));
        return;
      }
      const { port } = address;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
    server.on('error', reject);
  });

const keepRunning = () => Promise.resolve();

export async function ensureServer(): Promise<{
  url: string;
  stop: () => Promise<void>;
}> {
  if (process.env.DEMO_URL) {
    const url = process.env.DEMO_URL.replace(/\/$/, '');
    if (!(await reachable(url))) throw new Error(`Nothing is serving ${url}`);
    return { url, stop: keepRunning };
  }
  for (const port of [5173, 4173]) {
    const url = `http://localhost:${port}`;
    if (await reachable(url)) return { url, stop: keepRunning };
  }
  const port = await freePort();
  const url = `http://localhost:${port}`;
  const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(
    process.execPath,
    [vite, '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { stdio: 'inherit' },
  );
  const started = Date.now();
  while (Date.now() - started < 60_000) {
    if (await reachable(url)) return { url, stop: () => stopChild(child) };
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await stopChild(child);
  throw new Error('The app did not start');
}

export async function emptyDir(path: string) {
  await rm(path, { recursive: true, force: true });
  await mkdir(path, { recursive: true });
}
