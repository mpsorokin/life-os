// Keeps the installed app on the latest version.
//
// iOS does not look for updates when the app returns from the background, so we check
// on every return and once an hour. The new version opens with the next page,
// so the screen never reloads while in use.
import type { router as appRouter } from '@/app/router.tsx';
import { memoryValue } from '@/shared/lib/index.ts';

const CHECK_EVERY_MS = 60 * 60 * 1000;

type Router = Pick<typeof appRouter, 'state' | 'subscribe' | 'createHref'>;

// For the settings. No registration: there is no service worker here.
export const updateStore = memoryValue<{
  registration?: ServiceWorkerRegistration;
  ready?: boolean; // the next page opens in the new version
}>({});

export function checkForUpdates(
  registration: Pick<ServiceWorkerRegistration, 'update'>,
): void {
  const check = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    registration.update().catch(() => {}); // offline: try again next time
  };
  document.addEventListener('visibilitychange', check);
  setInterval(check, CHECK_EVERY_MS);
}

export function loadNextPageInFull(
  router: Router,
  go: (href: string) => void = (href) => window.location.assign(href),
): void {
  const start = router.state.location.pathname;
  const unsubscribe = router.subscribe((state) => {
    const next = state.navigation.location ?? state.location;
    if (next.pathname === start) return;
    unsubscribe();
    go(router.createHref(next));
  });
}
