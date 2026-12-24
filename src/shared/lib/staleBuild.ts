// После выхода новой версии старая страница не может догрузить свои файлы: их уже нет.
// Одна перезагрузка берёт новую версию, а защита по времени не даёт ей зациклиться.
const KEY = 'planner:reloadedAt';
const GUARD_MS = 10_000;

const CHUNK_ERROR =
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

export const isChunkLoadError = (error: unknown): boolean =>
  error instanceof Error && CHUNK_ERROR.test(error.message);

// Перезагружает страницу или открывает `to`. true, если перезагрузка началась.
export function reloadOnce(to?: string, now = Date.now()): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY));
    if (last && now - last < GUARD_MS) return false;
    sessionStorage.setItem(KEY, String(now));
  } catch {
    return false;
  }
  if (to) window.location.assign(to);
  else window.location.reload();
  return true;
}
