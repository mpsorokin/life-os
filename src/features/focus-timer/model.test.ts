// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { changePlanner, startEntry } from '@/entities/planner/index.ts';
import {
  chooseFocusTask,
  finishTimer,
  idleTimer,
  leftOf,
  pauseTimer,
  saveFocusSettings,
  sessionOf,
  startTimer,
  timerStore,
} from './model.ts';
import { DEFAULT_FOCUS, lengthsError } from './settings.ts';

const MINUTE = 60_000;
const pass = (minutes: number) =>
  vi.setSystemTime(Date.now() + minutes * MINUTE);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 14, 0) });
  saveFocusSettings(DEFAULT_FOCUS);
  timerStore.set(idleTimer(25));
});
afterEach(() => {
  vi.useRealTimers();
});

it('keeps a running session when the lengths change', () => {
  startTimer();
  pass(5);
  const before = timerStore.get();
  saveFocusSettings({ ...DEFAULT_FOCUS, lengths: [15, 50, 90], length: 15 });
  expect(timerStore.get()).toEqual(before);
  expect(leftOf(timerStore.get(), Date.now())).toBe(20 * MINUTE);
  // The old length is not offered any more, so the next one is the new first.
  finishTimer();
  expect(timerStore.get()).toEqual(idleTimer(15));
});

it('changes the length at once while nothing is running', () => {
  saveFocusSettings({ ...DEFAULT_FOCUS, length: 50 });
  expect(timerStore.get()).toEqual(idleTimer(50));
});

it('starts a break only after a full session', () => {
  saveFocusSettings({ ...DEFAULT_FOCUS, rest: 5 });
  startTimer();
  pass(10);
  finishTimer();
  expect(timerStore.get().rest).toBeUndefined();

  startTimer();
  pass(25);
  finishTimer();
  expect(timerStore.get()).toMatchObject({ rest: true, length: 5 });
  pass(5);
  finishTimer();
  expect(timerStore.get()).toEqual(idleTimer(25));
});

it('skips a break that ended while the app was closed', () => {
  saveFocusSettings({ ...DEFAULT_FOCUS, rest: 5 });
  startTimer();
  pass(120);
  finishTimer();
  expect(timerStore.get()).toEqual(idleTimer(25));
});

it('explains wrong lengths', () => {
  const error = (lengths: number[]) =>
    lengthsError({ ...DEFAULT_FOCUS, lengths });
  expect(error([25, 50, 90])).toBeNull();
  expect(error([25, 25, 90])).toMatch('differ');
  expect(error([0, 25, 90])).toMatch('from 1');
  expect(error([1.5, 25, 90])).toMatch('whole');
});

it('remembers what a session was for and when it ended before a pause', () => {
  const start = Date.now();
  chooseFocusTask('own-task');
  startTimer();
  pass(10);
  pauseTimer();
  pass(30);
  expect(sessionOf(timerStore.get(), Date.now())).toMatchObject({
    minutes: 10,
    task: 'own-task',
    start,
    end: start + 10 * MINUTE,
  });
  startTimer();
  pass(15);
  expect(sessionOf(timerStore.get(), Date.now())).toMatchObject({
    minutes: 25,
    start,
    end: start + 55 * MINUTE,
  });
});

it('takes the tracked task until something is chosen, and keeps “nothing”', () => {
  changePlanner((planner) =>
    startEntry(
      planner,
      { id: 'entry', project: null, note: '', task: 'tracked' },
      Date.now(),
    ),
  );
  startTimer();
  expect(timerStore.get().task).toBe('tracked');

  timerStore.set(idleTimer(25));
  chooseFocusTask(null);
  startTimer();
  pass(10);
  expect(sessionOf(timerStore.get(), Date.now())).not.toHaveProperty('task');
});
