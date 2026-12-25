// Notifications of this device: whether they are allowed, and showing one.
// The planner cannot see whether one has appeared: the system may hold it back.
import { useSyncExternalStore } from 'react';
import { isInstalled, isIos } from '@/features/install-app/index.ts';
import { isRecord, storedValue } from '@/shared/lib/index.ts';

export type DeviceStatus =
  | 'granted'
  | 'denied'
  | 'default' // not asked yet
  | 'install' // an iPhone shows them only for an installed app
  | 'unsupported';

export function deviceStatus(): DeviceStatus {
  if ('Notification' in window) return Notification.permission;
  return isIos() && !isInstalled() ? 'install' : 'unsupported';
}

const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};
// The user may change it in the settings of the browser and come back.
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('focus', listener);
  document.addEventListener('visibilitychange', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('focus', listener);
    document.removeEventListener('visibilitychange', listener);
  };
}
export const useDeviceStatus = () =>
  useSyncExternalStore(subscribe, deviceStatus);

// Only after a press of a button: browsers refuse a page that asks by itself.
export async function askPermission(): Promise<void> {
  await Notification.requestPermission();
  notify();
}

// The path to open on a press. The service worker takes it to an open page or
// opens a new one (public/notifications-sw.js).
export interface Note {
  title: string;
  text: string;
  tag: string; // a second one with the same tag takes the place of the first
  path: string;
}

// Rejects if the system did not take it
export async function showNote(
  { title, text, tag, path }: Note,
  onOpen: (path: string) => void,
): Promise<void> {
  const options = {
    body: text,
    tag,
    icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
    data: { path },
  };
  const worker = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  const registration = await worker?.getRegistration();
  if (registration?.active) {
    await registration.showNotification(title, options);
    return;
  }
  // No service worker, as in development. Android needs one and throws here.
  const note = new Notification(title, options);
  note.addEventListener('click', () => {
    window.focus();
    note.close();
    onOpen(path);
  });
}

/* What was delivered on this device */

const KEEP_MS = 3 * 24 * 60 * 60_000;

type Delivered = Record<string, number>; // id → the moment

export const deliveredStore = storedValue<Delivered>('delivered', (raw) =>
  Object.fromEntries(
    Object.entries(isRecord(raw) ? raw : {}).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  ),
);

// Marks them and gives back those that nobody has taken yet. Tabs do it one at a
// time and read what the others have written, so nothing is delivered twice.
export async function claim(ids: string[], now: number): Promise<string[]> {
  const take = () => {
    const known = { ...deliveredStore.written(), ...deliveredStore.get() };
    const fresh = ids.filter((id) => !Object.hasOwn(known, id));
    if (fresh.length > 0)
      deliveredStore.set(
        Object.fromEntries([
          ...Object.entries(known).filter(([, at]) => at > now - KEEP_MS),
          ...fresh.map((id) => [id, now] as const),
        ]),
      );
    return fresh;
  };
  const locks = navigator.locks as LockManager | undefined;
  return locks ? locks.request('planner:reminders', take) : take();
}
