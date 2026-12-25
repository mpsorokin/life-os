import { useSyncExternalStore } from 'react';

const second = () => Math.floor(Date.now() / 1000);

// A sleeping tab gets no ticks, so the clock is read again on return.
function subscribe(listener: () => void) {
  const timer = setInterval(listener, 500);
  document.addEventListener('visibilitychange', listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', listener);
  };
}
const never = () => () => {};

// Now in milliseconds, by whole seconds. Draws only the component that asks, and the
// plan is not touched. While it does not run, it is up to date only when drawn.
export const useSecond = (isRunning: boolean): number =>
  useSyncExternalStore(isRunning ? subscribe : never, second) * 1000;
