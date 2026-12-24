// Installing to the home screen.
//
// Chrome, Edge and Samsung Internet report that the app can be installed
// (`beforeinstallprompt`). The event can fire before Today loads, so
// we catch it at startup (src/app/main.tsx) and keep it until the card shows it.
// Safari has no such event: there the app is added by hand from the Share menu.
import { memoryValue, storedValue } from '@/shared/lib/index.ts';

type InstallOffer = Event & {
  prompt: () => Promise<unknown>;
};

export const offerStore = memoryValue<InstallOffer | null>(null);

// The card was dismissed: do not offer again.
export const dismissedStore = storedValue(
  'installDismissed',
  (raw) => raw === true,
);

export function listenForInstallOffer(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // our card instead of the browser banner
    offerStore.set(event as InstallOffer);
  });
  window.addEventListener('appinstalled', () => offerStore.set(null));
}

// The browser lets each offer be shown only once.
export async function promptInstall(): Promise<void> {
  const offer = offerStore.get();
  if (!offer) return;
  offerStore.set(null);
  try {
    await offer.prompt();
  } catch {
    // The browser no longer allows it and will offer again by itself.
  }
}

export const isInstalled = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS calls itself a Mac, but a Mac has no touch screen.
export const isIos = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// All data lives on the device, and the browser may erase it when space is low.
// An installed app is usually allowed to keep it for good, without a prompt.
export function keepDataWhenInstalled(): void {
  if (!isInstalled()) return;
  // Old browsers lack this function, although the types say it always exists.
  const storage = navigator.storage as StorageManager | undefined;
  storage?.persist?.().catch(() => {});
}
