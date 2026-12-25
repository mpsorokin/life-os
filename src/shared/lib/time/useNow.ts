import { useSyncExternalStore } from 'react';
import { planDay } from './moments.ts';

// One clock for the whole app, so all parts of the screen move to the new day
// together. It ticks every 30 seconds and on return to the app: a planner left
// open overnight shows the new day in the morning.
let now = new Date();
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const tick = () => {
  now = new Date();
  for (const listener of listeners) listener();
};
const onVisible = () => {
  if (document.visibilityState === 'visible') tick();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    now = new Date(); // nobody was looking at the clock
    timer = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}

export const useNow = (): Date => useSyncExternalStore(subscribe, () => now);

// The day of the plan. Unlike useNow() it draws the component anew only once a day.
export const useToday = (): string =>
  useSyncExternalStore(subscribe, () => planDay(now));
