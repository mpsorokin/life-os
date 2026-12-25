// A workout that goes on now: its clock, the rest between the sets and supersets.
// Only moments are stored, never a counter, so a reload, a locked phone and a tab that
// was asleep change nothing. What state it is in is worked out from them.
import { isFilled } from './sets.ts';
import type {
  Workout,
  WorkoutClock,
  WorkoutItem,
  WorkoutSet,
} from '../types.ts';

const MINUTE = 60_000;
const LONG_MS = 5 * 60 * MINUTE; // no workout: the clock was left on

export const REST_SECONDS = [60, 90, 120];
export const MORE_REST = 15; // seconds

/* The clock */

export const clockFrom = (now: number): WorkoutClock => ({
  startedAt: now,
  pausedMs: 0,
});

// Without the pauses. A clock of the device that was set back gives no less than zero.
export const elapsedOf = (
  { startedAt, pausedMs, pausedAt }: WorkoutClock,
  now: number,
) => Math.max(0, (pausedAt ?? now) - startedAt - pausedMs);

export const pauseWorkout = (workout: Workout, now: number): Workout =>
  workout.clock && workout.clock.pausedAt === undefined
    ? { ...workout, clock: { ...workout.clock, pausedAt: now } }
    : workout;

// The rest stood still too, so it ends later by the same time.
export function resumeWorkout(workout: Workout, now: number): Workout {
  const { clock, rest } = workout;
  if (clock?.pausedAt === undefined) return workout;
  const pause = Math.max(0, now - clock.pausedAt);
  return {
    ...workout,
    clock: {
      startedAt: clock.startedAt,
      pausedMs: clock.pausedMs + pause,
    },
    ...(rest && { rest: { ...rest, endsAt: rest.endsAt + pause } }),
  };
}

// The length to offer at the end, not set: too short, or the clock was left on
export const minutesFrom = (ms: number): number | undefined =>
  ms > LONG_MS ? undefined : Math.round(ms / MINUTE) || undefined;

export const wasLeftOn = (ms: number) => ms > LONG_MS;

// A finished workout has only its length: nothing can start its clock again.
export function withoutClock(workout: Workout): Workout {
  const kept = { ...workout };
  delete kept.clock;
  delete kept.rest;
  return kept;
}

/* Rest */

export const restLeft = ({ clock, rest }: Workout, now: number) =>
  rest ? Math.max(0, rest.endsAt - (clock?.pausedAt ?? now)) : 0;

export const startRest = (
  workout: Workout,
  set: string,
  seconds: number,
  now: number,
): Workout =>
  workout.clock
    ? {
        ...workout,
        rest: {
          set,
          endsAt: (workout.clock.pausedAt ?? now) + seconds * 1000,
        },
      }
    : workout;

// One that is over goes on from this moment.
export const addRest = (workout: Workout, now: number): Workout =>
  workout.rest
    ? startRest(
        workout,
        workout.rest.set,
        restLeft(workout, now) / 1000 + MORE_REST,
        now,
      )
    : workout;

export function withoutRest(workout: Workout): Workout {
  if (!workout.rest) return workout;
  const kept = { ...workout };
  delete kept.rest;
  return kept;
}

/* Supersets, in a workout or in a template of one */

interface Grouped {
  id: string;
  groupId?: string;
}

// The exercises done in turn with this one, itself too
export const groupOf = <T extends Grouped>(items: T[], item: T) =>
  item.groupId === undefined
    ? [item]
    : items.filter(({ groupId }) => groupId === item.groupId);

// The second one moves next to the first. The sets stay as they are.
export function linkItems<T extends Grouped>(
  items: T[],
  first: string,
  second: string,
  groupId: string,
): T[] {
  const other = items.find(({ id }) => id === second);
  const isFree = (id: string) =>
    items.some((item) => item.id === id && item.groupId === undefined);
  if (!other || first === second || !isFree(first) || !isFree(second))
    return items;
  return items.flatMap((item) => {
    if (item === other) return [];
    return item.id === first
      ? [
          { ...item, groupId },
          { ...other, groupId },
        ]
      : [item];
  });
}

const withoutGroup = <T extends Grouped>(item: T): T => {
  const kept = { ...item };
  delete kept.groupId;
  return kept;
};

export const unlinkItems = <T extends Grouped>(items: T[], groupId: string) =>
  items.map((item) => (item.groupId === groupId ? withoutGroup(item) : item));

// One exercise alone is no superset.
export const tidyGroups = <T extends Grouped>(items: T[]): T[] =>
  items.map((item) =>
    item.groupId !== undefined && groupOf(items, item).length < 2
      ? withoutGroup(item)
      : item,
  );

export interface SetPlace {
  item: WorkoutItem;
  set: WorkoutSet;
  number: number; // its place among the sets, from 1
}

// The sets in the order they are done in: A1, B1, A2, B2 in a superset. A round that
// one of the exercises does not have is done without it.
export const setsInOrder = (items: WorkoutItem[]): SetPlace[] =>
  items.flatMap((item) => {
    const group = groupOf(items, item);
    if (group[0] !== item) return [];
    const rounds = Math.max(...group.map(({ sets }) => sets.length));
    return Array.from({ length: rounds }, (_, i) =>
      group.flatMap((one): SetPlace[] => {
        const set = one.sets[i];
        return set ? [{ item: one, set, number: i + 1 }] : [];
      }),
    ).flat();
  });

// The first one that is not done after the given one, else from the beginning
export function nextSet({ items }: Workout, after?: string) {
  const order = setsInOrder(items);
  const from = order.findIndex(({ set }) => set.id === after) + 1;
  return [...order.slice(from), ...order.slice(0, from)].find(
    ({ set }) => !set.completed,
  );
}

// Whether it is time to rest after this set: in a superset, once the others have done
// the same round
export function isRoundDone({ items }: Workout, id: string): boolean {
  const item = items.find(({ sets }) => sets.some((set) => set.id === id));
  if (!item) return false;
  const round = item.sets.findIndex((set) => set.id === id);
  return groupOf(items, item).every(
    ({ sets }) => sets[round]?.completed !== false,
  );
}

/* After every change */

// The rest goes away with its set and with the mark of it. A set without reps is being
// corrected at the moment and gets its mark back.
export function tidySession(workout: Workout): Workout {
  const { rest, items } = workout;
  const set = items
    .flatMap(({ sets }) => sets)
    .find(({ id }) => id === rest?.set);
  const isOff = !set || (!set.completed && isFilled(set));
  return {
    ...(rest && isOff ? withoutRest(workout) : workout),
    items: tidyGroups(items),
  };
}
