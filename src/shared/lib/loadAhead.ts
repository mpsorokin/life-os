// Files that the first screen does without are loaded once it is there and the browser
// has nothing to do, so that they are at hand by the time they are needed.
type Load = () => Promise<unknown>;

let isStarted = false;
let loading = 0;
const waiting: Load[] = [];

function whenIdle(load: Load): void {
  const start = () => {
    loading += 1;
    load()
      .catch(() => {}) // it is tried again when it is needed
      .finally(() => {
        loading -= 1;
      });
  };
  // Safari does not have it yet.
  if ('requestIdleCallback' in window) requestIdleCallback(start);
  else setTimeout(start, 200);
}

export function loadAhead(load: Load): void {
  if (isStarted) whenIdle(load);
  else waiting.push(load);
}

// Called once, when the first screen is there
export function startLoadingAhead(): void {
  isStarted = true;
  waiting.splice(0).forEach(whenIdle);
}

// Nobody waits for such a file, so a failure is no reason to reload the page.
export const isLoadingAhead = () => loading > 0;
