// After a release an old page cannot load its remaining files: they are gone.
// One reload picks up the new version, and a time guard keeps it from looping.
const KEY = 'planner:reloadedAt';
const GUARD_MS = 10_000;

const CHUNK_ERROR =
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

export const isChunkLoadError = (error: unknown): boolean =>
  error instanceof Error && CHUNK_ERROR.test(error.message);

// Reloads the page or opens `to`. Returns true if the reload has started.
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
