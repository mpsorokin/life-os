// Установка на экран «Домой».
//
// Chrome, Edge и Samsung Internet сами сообщают, что приложение можно поставить
// (`beforeinstallprompt`). Событие бывает раньше, чем загрузится «Сегодня», поэтому
// ловим его при запуске (src/app/main.tsx) и храним, пока карточка его не покажет.
// В Safari такого события нет: там приложение добавляют вручную через «Поделиться».
import { memoryValue, storedValue } from '@/shared/lib/index.ts';

type InstallOffer = Event & {
  prompt: () => Promise<unknown>;
};

export const offerStore = memoryValue<InstallOffer | null>(null);

// Карточку закрыли: больше не предлагаем.
export const dismissedStore = storedValue(
  'installDismissed',
  (raw) => raw === true,
);

export function listenForInstallOffer(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // вместо плашки браузера наша карточка
    offerStore.set(event as InstallOffer);
  });
  window.addEventListener('appinstalled', () => offerStore.set(null));
}

// Одно предложение браузер разрешает показать один раз.
export async function promptInstall(): Promise<void> {
  const offer = offerStore.get();
  if (!offer) return;
  offerStore.set(null);
  try {
    await offer.prompt();
  } catch {
    // Браузер уже не разрешает: предложит снова сам.
  }
}

export const isInstalled = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS называет себя Mac, но у Mac нет сенсорного экрана.
export const isIos = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Все данные лежат на устройстве, а браузер может стереть их, когда мало места.
// Установленному приложению он обычно разрешает хранить их постоянно, без вопроса.
export function keepDataWhenInstalled(): void {
  if (!isInstalled()) return;
  // Старый браузер не знает этой функции, хотя по типам она есть всегда.
  const storage = navigator.storage as StorageManager | undefined;
  storage?.persist?.().catch(() => {});
}
