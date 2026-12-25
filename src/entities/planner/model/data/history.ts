// The history of changes, for reports about what was moved and when it was done.
// A record holds everything that one change did, so a closed step stands next to
// the task or the workout that closed it. The plan itself never reads it.
import { isDay, isRecord, isSame } from '@/shared/lib/index.ts';
import { stageOf } from '../work/board.ts';
import { isExampleId } from './example.ts';
import { findTask } from '../tasks/repeats.ts';
import { minutesOf } from '../tasks/schedule.ts';
import type {
  Deadline,
  Direction,
  Goal,
  GymImport,
  Planner,
  Stage,
  Task,
} from '../types.ts';

// Where a task stood in the plan
export interface Plan {
  date: string | null;
  week: string | null;
  time: string | null;
  night?: true; // after midnight
  minutes: number;
  due: Deadline | null;
  someday?: true;
}

// `task` is an id. Each occurrence of a repeating task has its own.
export type PlanEvent =
  | { kind: 'added'; task: string; plan: Plan; stage: Stage; repeats?: true }
  | { kind: 'planned'; task: string; from: Plan; to: Plan }
  | { kind: 'status'; task: string; from: Stage; to: Stage }
  | {
      kind: 'removed';
      task: string;
      title: string; // the plan no longer knows it
      dir: Direction;
      project?: string;
    }
  | {
      kind: 'step';
      of: 'goal' | 'skill';
      owner: string;
      step: string;
      done: boolean;
    }
  | { kind: 'workout'; workout: string; date: string; done: boolean }
  // Old workouts and weights were added at once, or taken back. They were not done now,
  // so they have no events of their own.
  | {
      kind: 'import';
      batch: string;
      workouts: number;
      weights: number;
      done: boolean;
    }
  // The date of a milestone was changed
  | {
      kind: 'moved';
      goal: string;
      milestone: string;
      from: string;
      to: string;
    }
  // A milestone was reached or, without it, the goal itself was completed
  | { kind: 'reached'; goal: string; milestone: string | null; done: boolean };

export interface PlanChange {
  id: string;
  at: number; // milliseconds since the epoch
  day: string; // the day of the plan at that moment, see planDay()
  where: string; // the page it was made on, '' is Today
  events: PlanEvent[];
  undoes?: string; // the change it takes back, `events` lead to the old state
}

const planOf = (task: Task): Plan => ({
  date: task.date,
  week: task.week ?? null,
  time: task.time,
  minutes: minutesOf(task),
  due: task.due ?? null,
  ...(task.night && { night: true }),
  ...(task.someday && { someday: true }),
});

const removed = (task: Task): PlanEvent => ({
  kind: 'removed',
  task: task.id,
  title: task.title,
  dir: task.dir,
  ...(task.project && { project: task.project }),
});

function taskEvents(before: Planner, after: Planner): PlanEvent[] {
  if (before.tasks === after.tasks && before.repeats === after.repeats)
    return [];
  const kept = new Set(before.tasks);
  const ids = new Set([
    ...after.tasks.filter((task) => !kept.has(task)).map((task) => task.id),
    ...before.tasks.map((task) => task.id),
  ]);
  // An occurrence that was never stored leaves only a gap in its rule.
  for (const repeat of after.repeats) {
    const old = before.repeats.find(({ id }) => id === repeat.id);
    if (old && old.skip !== repeat.skip)
      for (const day of [...old.skip, ...repeat.skip])
        ids.add(`${repeat.id}@${day}`);
  }
  const now = new Map(after.tasks.map((task) => [task.id, task]));
  return [...ids].flatMap((id): PlanEvent[] => {
    const next = now.get(id) ?? findTask(after, id);
    if (next && kept.has(next)) return [];
    const was = findTask(before, id);
    if (!next) return was ? [removed(was)] : [];
    const plan = planOf(next);
    const stage = stageOf(next);
    if (!was) return [{ kind: 'added', task: id, plan, stage }];
    const from = planOf(was);
    return [
      ...(isSame(from, plan)
        ? []
        : [{ kind: 'planned' as const, task: id, from, to: plan }]),
      ...(stageOf(was) === stage
        ? []
        : [
            {
              kind: 'status' as const,
              task: id,
              from: stageOf(was),
              to: stage,
            },
          ]),
    ];
  });
}

function repeatEvents(before: Planner, after: Planner): PlanEvent[] {
  if (before.repeats === after.repeats) return [];
  const old = new Set(before.repeats.map(({ id }) => id));
  const now = new Set(after.repeats.map(({ id }) => id));
  return [
    ...after.repeats
      .filter(({ id }) => !old.has(id))
      .map(({ id, start, weekly, task }): PlanEvent => ({
        kind: 'added',
        task: id,
        plan: {
          date: weekly ? null : start,
          week: weekly ? start : null,
          time: task.time,
          minutes: minutesOf(task),
          due: null,
        },
        stage: 'todo',
        repeats: true,
      })),
    ...before.repeats
      .filter(({ id }) => !now.has(id))
      .map(({ id, task }) => removed({ ...task, id, date: null, done: false })),
  ];
}

interface Owner {
  id: string;
  steps: { id: string; done: boolean }[];
}

function stepEvents(
  of: 'goal' | 'skill',
  before: Owner[],
  after: Owner[],
): PlanEvent[] {
  const old = new Map(before.map((owner) => [owner.id, owner]));
  return after.flatMap((owner) => {
    const was = old.get(owner.id);
    if (!was || was === owner) return [];
    return owner.steps.flatMap(({ id: step, done }): PlanEvent[] => {
      const known = was.steps.find(({ id }) => id === step);
      return known && known.done !== done
        ? [{ kind: 'step', of, owner: owner.id, step, done }]
        : [];
    });
  });
}

function goalEvents(before: Goal[], after: Goal[]): PlanEvent[] {
  if (before === after) return [];
  const old = new Map(before.map((goal) => [goal.id, goal]));
  return after.flatMap((goal): PlanEvent[] => {
    const was = old.get(goal.id);
    if (!was || was === goal) return [];
    const reached = (milestone: string | null, done: boolean) => ({
      kind: 'reached' as const,
      goal: goal.id,
      milestone,
      done,
    });
    return [
      ...(goal.milestones ?? []).flatMap(
        ({ id, date, completed }): PlanEvent[] => {
          const known = was.milestones?.find((other) => other.id === id);
          if (!known) return [];
          return [
            ...(known.date === date
              ? []
              : [
                  {
                    kind: 'moved' as const,
                    goal: goal.id,
                    milestone: id,
                    from: known.date,
                    to: date,
                  },
                ]),
            ...(Boolean(known.completed) === Boolean(completed)
              ? []
              : [reached(id, Boolean(completed))]),
          ];
        },
      ),
      ...(Boolean(was.completed) === Boolean(goal.completed)
        ? []
        : [reached(null, Boolean(goal.completed))]),
    ];
  });
}

function importsBetween(before: Planner, after: Planner) {
  if (before.imports === after.imports) return [];
  const without = (list: GymImport[], other: GymImport[]) =>
    list.filter(({ id }) => !other.some((batch) => batch.id === id));
  const event = (done: boolean) => (batch: GymImport) => ({
    kind: 'import' as const,
    batch: batch.id,
    workouts: batch.workouts.length,
    weights: Object.keys(batch.weights).length,
    done,
  });
  return [
    ...without(after.imports, before.imports).map(event(true)),
    ...without(before.imports, after.imports).map(event(false)),
  ];
}

// Only finished workouts count: one in progress changes with every set.
function workoutEvents(before: Planner, after: Planner): PlanEvent[] {
  if (before.workouts === after.workouts) return [];
  const moved = new Set(
    importsBetween(before, after).map(({ batch }) => batch),
  );
  const finished = (planner: Planner) =>
    planner.workouts.filter(
      ({ done, source }) => done && !(source && moved.has(source.batch)),
    );
  const old = finished(before);
  const now = finished(after);
  const without = (list: typeof old, other: typeof old) =>
    list.filter(({ id }) => !other.some((workout) => workout.id === id));
  const event = (done: boolean) => (workout: { id: string; date: string }) => ({
    kind: 'workout' as const,
    workout: workout.id,
    date: workout.date,
    done,
  });
  return [
    ...without(now, old).map(event(true)),
    ...without(old, now).map(event(false)),
  ];
}

// The made-up entries leave no history. The steps of the built-in skills are
// taken for made-up ones until the example is removed.
function isMadeUp(event: PlanEvent, example: boolean): boolean {
  if (event.kind === 'step')
    return event.of === 'goal' ? isExampleId(event.owner) : example;
  if (event.kind === 'moved' || event.kind === 'reached')
    return isExampleId(event.goal);
  if (event.kind === 'import') return false;
  return isExampleId(event.kind === 'workout' ? event.workout : event.task);
}

const skillsOf = (planner: Planner) => planner.trees.flatMap((t) => t.skills);

export function eventsBetween(before: Planner, after: Planner): PlanEvent[] {
  const example = before.example || after.example;
  return [
    ...repeatEvents(before, after),
    ...taskEvents(before, after),
    ...stepEvents('goal', before.goals, after.goals),
    ...stepEvents('skill', skillsOf(before), skillsOf(after)),
    ...goalEvents(before.goals, after.goals),
    ...workoutEvents(before, after),
    ...importsBetween(before, after),
  ].filter((event) => !isMadeUp(event, example));
}

// Oldest first, without the changes that were undone. One that was delivered twice
// counts once.
export function lastingChanges(changes: PlanChange[]): PlanChange[] {
  const undone = new Set(changes.flatMap(({ undoes }) => undoes ?? []));
  return [...new Map(changes.map((change) => [change.id, change])).values()]
    .filter(({ id, undoes }) => !undoes && !undone.has(id))
    .sort((a, b) => a.at - b.at);
}

// When each task was done. A task that was done before the history began, or was
// opened again, is not here: its time is not known.
export function doneTimes(changes: PlanChange[]): Map<string, number> {
  const times = new Map<string, number>();
  for (const { at, events } of lastingChanges(changes))
    for (const event of events)
      if (event.kind === 'status' && event.to === 'done')
        times.set(event.task, at);
      else if (event.kind === 'status' || event.kind === 'removed')
        times.delete(event.task);
  return times;
}

// The fields that the known events are shown and counted by
function isEvent(raw: unknown): boolean {
  if (!isRecord(raw) || typeof raw.kind !== 'string') return false;
  const areTexts = (...keys: string[]) =>
    keys.every((key) => typeof raw[key] === 'string');
  switch (raw.kind) {
    case 'added':
    case 'planned':
      return areTexts('task');
    case 'status':
      return areTexts('task', 'from', 'to');
    case 'removed':
      return areTexts('task', 'title');
    case 'step':
      return areTexts('of', 'owner', 'step');
    case 'moved':
      return areTexts('goal', 'milestone', 'from', 'to');
    case 'reached':
      return areTexts('goal');
    case 'workout':
      return areTexts('workout', 'date') && isDay(raw.date as string);
    case 'import':
      return areTexts('batch');
    default:
      return true;
  }
}

// The history in a file. A part that a newer version has added stays as it is.
export function isHistory(raw: unknown): raw is PlanChange[] {
  if (!Array.isArray(raw)) return false;
  const ids = new Set(raw.map((change) => isRecord(change) && change.id));
  return (
    ids.size === raw.length &&
    raw.every(
      (change) =>
        isRecord(change) &&
        typeof change.id === 'string' &&
        Number.isFinite(change.at) &&
        typeof change.day === 'string' &&
        isDay(change.day) &&
        typeof change.where === 'string' &&
        (change.undoes === undefined || typeof change.undoes === 'string') &&
        Array.isArray(change.events) &&
        change.events.every(isEvent),
    )
  );
}
