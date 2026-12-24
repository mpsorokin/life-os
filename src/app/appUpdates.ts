// Держит установленное приложение на последней версии.
//
// iOS не ищет обновление, когда приложение возвращается из фона, поэтому проверяем сами:
// при каждом возврате и раз в час. Новая версия открывается со следующей страницей,
// чтобы не перезагружать экран под руками.
import type { router as appRouter } from '@/app/router.tsx';

const CHECK_EVERY_MS = 60 * 60 * 1000;

type Router = Pick<typeof appRouter, 'state' | 'subscribe' | 'createHref'>;

export function checkForUpdates(
  registration: Pick<ServiceWorkerRegistration, 'update'>,
): void {
  const check = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return;
    registration.update().catch(() => {}); // нет сети: попробуем в следующий раз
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
