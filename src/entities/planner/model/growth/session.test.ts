import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_FORMATS, formatsStore, planDay } from '@/shared/lib/index.ts';
import { plannerError } from '../data/check.ts';
import { examplePlanner } from '../data/example.ts';
import { planText, readPlanner } from '../data/migrate.ts';
import { applyRows, rowsBetween } from '../data/rows.ts';
import {
  changeDraft,
  correctWorkout,
  finishWorkout,
  startWorkout,
} from './gym.ts';
import {
  addRest,
  clockFrom,
  elapsedOf,
  isRoundDone,
  linkItems,
  minutesFrom,
  nextSet,
  pauseWorkout,
  restLeft,
  resumeWorkout,
  setsInOrder,
  startRest,
  unlinkItems,
  wasLeftOn,
} from './session.ts';
import { editSet, itemOf } from './sets.ts';
import type { Workout, WorkoutItem } from '../types.ts';

const DAY = '2026-12-24';
const at = (time: string, day = DAY) => new Date(`${day}T${time}:00`).getTime();
const planner = { ...examplePlanner(DAY), workouts: [] };

const items = [
  itemOf('a', 'Dips', [8, 8, 8]),
  itemOf('x', 'Squats', [20]),
  itemOf('b', 'Pull-ups', [5, 5]),
];
const session = (more: Partial<Workout> = {}): Workout => ({
  id: 'own-w',
  date: DAY,
  name: 'Workout',
  done: false,
  items,
  clock: clockFrom(at('18:00')),
  ...more,
});
const inPlan = (workout: Workout) => ({ ...planner, workouts: [workout] });
const elapsed = (workout: Workout, now: number) =>
  workout.clock && elapsedOf(workout.clock, now);
const reload = (workout: Workout) => {
  const text = planText(inPlan(workout));
  const [read] = readPlanner(JSON.parse(text))?.workouts ?? [];
  if (!read) throw new Error('nothing was read');
  return read;
};
const marks =
  (...done: string[]) =>
  (item: WorkoutItem) => ({
    ...item,
    sets: item.sets.map((s) => ({ ...s, completed: done.includes(s.id) })),
  });

afterEach(() => formatsStore.set(DEFAULT_FORMATS));

describe('the clock', () => {
  it('leaves out a pause, once', () => {
    const paused = pauseWorkout(session(), at('18:20'));
    expect(elapsed(paused, at('18:24'))).toBe(20 * 60_000);
    expect(pauseWorkout(paused, at('18:22'))).toBe(paused);
    const again = reload(resumeWorkout(reload(paused), at('18:25')));
    expect(resumeWorkout(again, at('18:40'))).toBe(again);
    expect(minutesFrom(elapsed(again, at('19:00')) ?? 0)).toBe(55);
  });

  it('survives a clock of the device that jumps back', () => {
    expect(elapsed(session(), at('17:00'))).toBe(0);
    const paused = pauseWorkout(session(), at('18:20'));
    expect(resumeWorkout(paused, at('18:10')).clock?.pausedMs).toBe(0);
  });

  it('offers no length for one that was left on or has just begun', () => {
    const night = 14 * 60 * 60_000;
    expect(minutesFrom(night)).toBeUndefined();
    expect(wasLeftOn(night)).toBe(true);
    expect(minutesFrom(20_000)).toBeUndefined();
    expect(wasLeftOn(20_000)).toBe(false);
  });

  it('keeps the day of the start over midnight', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, dayEnds: 180 });
    const start = at('00:30', '2026-12-25');
    const plan = startWorkout(planner, 'own-w', planDay(start), start);
    expect(plan.workouts[0]).toMatchObject({
      date: DAY,
      clock: { startedAt: start },
    });
    const late = session({ clock: clockFrom(at('23:40')) });
    expect(elapsed(late, at('00:20', '2026-12-25'))).toBe(40 * 60_000);
    expect(finishWorkout(inPlan(late), late).workouts[0]?.date).toBe(DAY);
  });

  it('is not there for a past workout, nor after the end', () => {
    const [past] = startWorkout(planner, 'own-w', DAY).workouts;
    expect(past).not.toHaveProperty('clock');
    const now = startRest(session(), 'a-0', 90, at('18:10'));
    const plan = finishWorkout(inPlan(now), { ...now, minutes: 55 });
    expect(plan.workouts).toHaveLength(1);
    expect(plan.workouts[0]).toMatchObject({ done: true, minutes: 55 });
    expect(plan.workouts[0]).not.toHaveProperty('clock');
    expect(plan.workouts[0]).not.toHaveProperty('rest');
    expect(finishWorkout(plan, { ...now, minutes: 60 })).toBe(plan);
  });

  it('is not needed to finish an older draft', () => {
    const draft = session({ clock: undefined });
    const [done] = finishWorkout(inPlan(draft), draft).workouts;
    expect(done?.done).toBe(true);
    expect(done?.minutes).toBeUndefined();
  });
});

describe('the rest', () => {
  const start = at('18:10');
  const resting = startRest(session(), 'a-0', 90, start);

  it('goes on while the tab sleeps, and stands still in a pause', () => {
    expect(restLeft(resting, start + 75_000)).toBe(15_000);
    expect(restLeft(resting, start + 600_000)).toBe(0);
    const paused = pauseWorkout(resting, start + 30_000);
    expect(restLeft(paused, start + 300_000)).toBe(60_000);
    const back = resumeWorkout(paused, start + 300_000);
    expect(restLeft(back, start + 310_000)).toBe(50_000);
  });

  it('gets longer, also after its end', () => {
    expect(restLeft(addRest(resting, start), start)).toBe(105_000);
    const late = start + 600_000;
    expect(restLeft(addRest(resting, late), late)).toBe(15_000);
  });

  it('needs a clock', () => {
    const past = session({ clock: undefined });
    expect(startRest(past, 'a-0', 90, start)).toBe(past);
  });

  it('goes away with its set and with the mark, not while reps are typed', () => {
    const after = (edit: (item: WorkoutItem) => WorkoutItem) =>
      changeDraft(inPlan(resting), 'own-w', (w) => ({
        ...w,
        items: w.items.map(edit),
      })).workouts[0]?.rest;
    const edited = (patch: object) => (item: WorkoutItem) => ({
      ...item,
      sets: item.sets.map((s) => (s.id === 'a-0' ? editSet(s, patch) : s)),
    });
    expect(after((item) => item)).toEqual(resting.rest);
    expect(after(edited({ reps: null }))).toEqual(resting.rest);
    expect(after(edited({ completed: false }))).toBeUndefined();
    expect(
      after((i) => ({ ...i, sets: i.sets.filter((s) => s.id !== 'a-0') })),
    ).toBeUndefined();
  });
});

describe('a superset', () => {
  const linked = linkItems(items, 'a', 'b', 'g');
  const order = (list: WorkoutItem[]) =>
    setsInOrder(list).map(({ set }) => set.id);

  it('goes round by round, also with 3 and 2 sets', () => {
    expect(linked.map(({ id }) => id)).toEqual(['a', 'b', 'x']);
    expect(order(linked)).toEqual(['a-0', 'b-0', 'a-1', 'b-1', 'a-2', 'x-0']);
    const workout = session({ items: linked.map(marks('a-0')) });
    expect(nextSet(workout, 'a-0')?.set.id).toBe('b-0');
    expect(nextSet(workout, 'x-0')?.set.id).toBe('b-0');
    expect(nextSet(session({ items: linked }))).toBeUndefined();
  });

  it('rests after a round', () => {
    const after = (id: string, ...done: string[]) =>
      isRoundDone(session({ items: linked.map(marks(...done)) }), id);
    expect(after('a-0', 'a-0')).toBe(false);
    expect(after('b-0', 'a-0', 'b-0')).toBe(true);
    expect(after('a-2', 'a-2')).toBe(true);
    expect(after('x-0', 'x-0')).toBe(true);
    expect(after('gone')).toBe(false);
  });

  it('keeps the sets when it is linked and split', () => {
    const sets = (list: WorkoutItem[]) => list.map(({ sets: s }) => s);
    const split = unlinkItems(linked, 'g');
    expect(sets(split)).toEqual(
      [items[0], items[2], items[1]].map((i) => i?.sets),
    );
    expect(split.some((item) => 'groupId' in item)).toBe(false);
    // One that is taken, itself and one that is gone
    expect(linkItems(linked, 'x', 'a', 'h')).toBe(linked);
    expect(linkItems(items, 'a', 'a', 'h')).toBe(items);
    expect(linkItems(items, 'a', 'gone', 'h')).toBe(items);
  });

  it('is none with one exercise left', () => {
    const plan = inPlan(session({ items: linked }));
    const next = changeDraft(plan, 'own-w', (w) => ({
      ...w,
      items: w.items.filter(({ id }) => id !== 'b'),
    }));
    expect(next.workouts[0]?.items).toEqual([items[0], items[1]]);
    const some = session({ items: linked.map(marks('a-0', 'x-0')) });
    const done = finishWorkout(inPlan(some), some);
    expect(done.workouts[0]?.items.map((i) => i.groupId)).toEqual([
      undefined,
      undefined,
    ]);
    const whole = finishWorkout(plan, session({ items: linked }));
    const [before] = whole.workouts;
    if (!before) throw new Error('nothing was finished');
    expect(before.items[0]?.groupId).toBe('g');
    const corrected = correctWorkout(whole, before, {
      ...before,
      items: before.items.filter(({ id }) => id !== 'b'),
    });
    expect(corrected.workouts[0]?.items[0]).not.toHaveProperty('groupId');
  });
});

it('a session is stored, compared by rows and checked in a file', () => {
  const full = pauseWorkout(
    startRest(
      session({ items: linkItems(items, 'a', 'b', 'g') }),
      'a-0',
      90,
      at('18:10'),
    ),
    at('18:11'),
  );
  expect(reload(full)).toEqual(full);
  const plan = inPlan(full);
  const changes = rowsBetween(planner, plan);
  expect(applyRows(planner, changes)).toEqual(plan);
  expect(applyRows(plan, changes)).toEqual(plan);
  expect(plannerError(plan)).toBeNull();
  for (const wrong of [
    { clock: { startedAt: '18:00', pausedMs: 0 } },
    { clock: { startedAt: 1, pausedMs: -1 } },
    { rest: { set: 'a-0' } },
    { items: [{ ...items[0], groupId: 1 }] },
  ])
    expect(plannerError(inPlan({ ...full, ...wrong } as Workout))).toContain(
      'has a wrong',
    );
});
