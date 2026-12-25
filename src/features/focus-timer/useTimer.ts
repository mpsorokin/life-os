import { useEffect, useState } from 'react';
import { pad2, useStoredValue } from '@/shared/lib/index.ts';
import { leftOf, pauseTimer, startTimer, timerStore } from './model.ts';

const clockLabel = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${pad2(seconds % 60)}`;
};

// The timer as it is on the screen, ticking while it runs
export function useTimer() {
  const timer = useStoredValue(timerStore);
  const [now, setNow] = useState(() => Date.now());
  const running = timer.endsAt !== null;
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [running]);

  const total = timer.length * 60_000;
  const left = Math.min(total, leftOf(timer, now));
  return {
    timer,
    running,
    clock: clockLabel(left),
    share: 1 - left / total,
    playLabel: running
      ? 'Pause'
      : timer.rest
        ? 'Go on with the break'
        : 'Start focus',
    finishLabel: timer.rest ? 'End the break' : 'Finish and record',
    play: () => {
      setNow(Date.now());
      if (running) pauseTimer();
      else startTimer();
    },
  };
}
