import { useSyncExternalStore } from 'react';
import { storedValue } from '@/shared/lib/index.ts';

// 'auto' — как в системе. Ключ и вид значения читает ещё и скрипт в index.html.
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

// Если выбор совпал с системой, снова следуем за системой.
export function toggleTheme(): void {
  const dark = !isDark();
  if (dark === system.matches) themeStore.set('auto');
  else themeStore.set(dark ? 'dark' : 'light');
}

export function startTheme(): void {
  const apply = () => {
    const dark = isDark();
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#2b211c' : '#eee3dd');
  };
  apply();
  subscribe(apply);
}
