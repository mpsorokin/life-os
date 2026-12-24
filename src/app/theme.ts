import { useSyncExternalStore } from 'react';
import { accentStore } from '@/app/accent.ts';
import { storedValue } from '@/shared/lib/index.ts';

// 'auto' follows the system. The script in index.html reads the same key and value.
type Theme = 'auto' | 'light' | 'dark';

const themeStore = storedValue<Theme>('theme', (raw) =>
  raw === 'light' || raw === 'dark' ? raw : 'auto',
);
const system = window.matchMedia('(prefers-color-scheme: dark)');

const isDark = () => {
  const theme = themeStore.get();
  return theme === 'dark' || (theme === 'auto' && system.matches);
};

function subscribe(listener: () => void): () => void {
  const stop = themeStore.subscribe(listener);
  system.addEventListener('change', listener);
  return () => {
    stop();
    system.removeEventListener('change', listener);
  };
}

export const useIsDark = () => useSyncExternalStore(subscribe, isDark);

// If the choice matches the system, go back to following the system.
export function toggleTheme(): void {
  const dark = !isDark();
  if (dark === system.matches) themeStore.set('auto');
  else themeStore.set(dark ? 'dark' : 'light');
}

export function startTheme(): void {
  const apply = () => {
    const root = document.documentElement;
    root.dataset.theme = isDark() ? 'dark' : 'light';
    root.dataset.accent = accentStore.get();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        'content',
        getComputedStyle(root).getPropertyValue('--page-top').trim(),
      );
  };
  apply();
  subscribe(apply);
  accentStore.subscribe(apply);
}
