// Focus timer. It stores the moment it ends, not a counter, so it keeps going
// on other pages, after a reload and with the app closed.
import {
  changePlanner,
  currentPlanner,
  runningEntry,
  saveFocus,
  type FocusSession,
  type Planner,
} from '@/entities/planner/index.ts';
import { isRecord, planDay, storedValue, uid } from '@/shared/lib/index.ts';
import { showToast } from '@/shared/ui/index.ts';
import { focusSettings, type FocusSettings } from './settings.ts';
import { playSound } from './sound.ts';

export interface FocusTimer {
  id: string | null; // the session, null until started
  length: number; // minutes
  left: number; // ms, while paused
  endsAt: number | null; // null while paused
  rest?: true; // a break: it is not recorded
  // What the session is for. Null: nothing, by choice. Not set: nobody has chosen.
  task?: string | null;
  startedAt?: number; // the first start of the session
  pausedAt?: number; // the last pause, while it lasts
}

const MINUTE = 60_000;

export const idleTimer = (length: number): FocusTimer => ({
  id: null,
  length,
  left: length * MINUTE,
  endsAt: null,
});

const isTimer = (raw: unknown): raw is FocusTimer => {
  if (!isRecord(raw)) return false;
  const { id, length, left, endsAt } = raw;
  return (
    (id === null || typeof id === 'string') &&
    typeof length === 'number' &&
    typeof left === 'number' &&
    (endsAt === null || typeof endsAt === 'number')
  );
};

export const timerStore = storedValue<FocusTimer>('focus', (raw) =>
  isTimer(raw) ? raw : idleTimer(focusSettings.get().length),
);

export const leftOf = (timer: FocusTimer, now: number) =>
  Math.max(0, timer.endsAt === null ? timer.left : timer.endsAt - now);

// What to record if the timer is stopped at this moment: the whole minutes that
// passed, or null for a break and for less than a minute.
export function sessionOf(timer: FocusTimer, now: number): FocusSession | null {
  const { id, length, endsAt, rest, task, startedAt, pausedAt } = timer;
  const minutes = Math.floor((length * MINUTE - leftOf(timer, now)) / MINUTE);
  if (!id || rest || minutes < 1) return null;
  // The app may be opened long after the end: count the day it ended.
  const end = Math.min(now, endsAt ?? pausedAt ?? now);
  return {
    id,
    date: planDay(Math.min(now, endsAt ?? now)),
    minutes,
    ...(task && { task }),
    ...(startedAt !== undefined && { start: startedAt, end }),
  };
}

// What the next session is for. Until something is chosen it is the task that is
// being tracked.
export const nextTask = ({ task }: FocusTimer, planner: Planner) =>
  task === undefined ? runningEntry(planner)?.task : task;

export function startTimer(): void {
  const timer = timerStore.get();
  const now = Date.now();
  const isNew = timer.id === null;
  const task = isNew ? nextTask(timer, currentPlanner()) : timer.task;
  timerStore.set({
    ...timer,
    id: timer.id ?? uid(),
    endsAt: now + timer.left,
    pausedAt: undefined,
    ...(isNew && { startedAt: now }),
    ...(task !== undefined && { task }),
  });
}

// A session for a task, of the length that is chosen. Time tracking is left alone.
export function startFocus(task: string): void {
  chooseFocusTask(task);
  startTimer();
}

// Null: for nothing in particular, also while a task is being tracked
export function chooseFocusTask(id: string | null): void {
  timerStore.set({ ...timerStore.get(), task: id });
}

export function pauseTimer(): void {
  const timer = timerStore.get();
  const now = Date.now();
  timerStore.set({
    ...timer,
    left: leftOf(timer, now),
    endsAt: null,
    pausedAt: now,
  });
}

// The length for the next session: the last one if it is still offered
function nextLength(last?: number): number {
  const { lengths, length } = focusSettings.get();
  return last !== undefined && lengths.includes(last) ? last : length;
}

// A session that has started goes on as it was.
export function saveFocusSettings(settings: FocusSettings): void {
  focusSettings.set(settings);
  if (!timerStore.get().id) timerStore.set(idleTimer(settings.length));
}

// Records the whole minutes that passed and gets ready for the next session,
// or for a break if the session ran to its end.
export function finishTimer(): void {
  const timer = timerStore.get();
  const { length, endsAt } = timer;
  const now = Date.now();
  const left = leftOf(timer, now);
  const { rest, sound } = focusSettings.get();
  if (left === 0 && sound) playSound();
  if (timer.rest) {
    timerStore.set(idleTimer(nextLength()));
    if (left === 0) showToast('The break is over');
    return;
  }
  // The app may be opened long after the end, when the break is over too.
  const restEnd = (endsAt ?? now) + rest * MINUTE;
  timerStore.set(
    left === 0 && rest > 0 && restEnd > now
      ? {
          id: uid(),
          length: rest,
          left: rest * MINUTE,
          endsAt: restEnd,
          rest: true,
        }
      : idleTimer(nextLength(length)),
  );
  const session = sessionOf(timer, now);
  if (!session) return;
  changePlanner(
    (planner) => saveFocus(planner, session),
    `Focus: ${session.minutes} min recorded`,
  );
}
