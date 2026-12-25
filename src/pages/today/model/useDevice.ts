import { useSyncExternalStore } from 'react';
import type { Device } from '@/entities/account/index.ts';

// The width at which the styles turn to one column (today.css)
const PHONE = '(max-width: 640px)';

const subscribe = (listener: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};

export const useDevice = (): Device =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches)
    ? 'phone'
    : 'desktop';
