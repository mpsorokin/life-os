// Focus timer. It stores the moment it ends, not a counter, so it keeps going
// on other pages, after a reload and with the app closed.
import { changePlanner, saveFocus } from '@/entities/planner/index.ts';
import { storedValue, toDay, uid } from '@/shared/lib/index.ts';

export const LENGTHS = [25, 50, 90];

export interface FocusTimer {
  id: string | null; // the session, null until started
  length: number; // minutes
  left: number; // ms, while paused
  endsAt: number | null; // null while paused
}

const MINUTE = 60_000;

export const idleTimer = (length: number): FocusTimer => ({
  id: null,
  length,
  left: length * MINUTE,
  endsAt: null,
});

const isTimer = (raw: unknown): raw is FocusTimer => {
  if (typeof raw !== 'object' || raw === null) return false;
  const { id, length, left, endsAt } = raw as Record<string, unknown>;
  return (
    (id === null || typeof id === 'string') &&
    typeof length === 'number' &&
    typeof left === 'number' &&
    (endsAt === null || typeof endsAt === 'number')
  );
};

export const timerStore = storedValue<FocusTimer>('focus', (raw) =>
  isTimer(raw) ? raw : idleTimer(25),
);

export const leftOf = (timer: FocusTimer, now: number) =>
  Math.max(0, timer.endsAt === null ? timer.left : timer.endsAt - now);

export function startTimer(): void {
  const timer = timerStore.get();
  timerStore.set({
    ...timer,
    id: timer.id ?? uid(),
    endsAt: Date.now() + timer.left,
  });
}

export function pauseTimer(): void {
  const timer = timerStore.get();
  timerStore.set({ ...timer, left: leftOf(timer, Date.now()), endsAt: null });
}

// Records the whole minutes that passed and gets ready for the next session.
export function finishTimer(): void {
  const timer = timerStore.get();
  const { id, length, endsAt } = timer;
  const now = Date.now();
  const minutes = Math.floor((length * MINUTE - leftOf(timer, now)) / MINUTE);
  timerStore.set(idleTimer(length));
  if (!id || minutes < 1) return;
  // The app may be opened long after the end: count the day it ended.
  const date = toDay(new Date(Math.min(now, endsAt ?? now)));
  changePlanner(
    (planner) => saveFocus(planner, { id, date, minutes }),
    `Фокус: ${minutes} мин записано`,
  );
}
