import { expect, it } from 'vitest';
import { examplePlanner } from '../data/example.ts';
import {
  changeDraft,
  correctWorkout,
  currentWorkout,
  draftsOf,
  finishWorkout,
  journalOf,
  newWorkout,
  pastExercises,
  pastWorkouts,
  setWeight,
  startWorkout,
  weightAverage,
  type JournalFilter,
} from './gym.ts';
import { findSkill } from './skills.ts';
import { eventsBetween } from '../data/history.ts';
import type { Workout } from '../types.ts';
import { itemOf, markFilled } from './sets.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);

const workout = (id: string, date: string, more: Partial<Workout> = {}) => ({
  id,
  date,
  name: 'Workout',
  done: true,
  items: [itemOf('Dips', 'Dips', [8])],
  ...more,
});
const withWorkouts = (...workouts: Workout[]) => ({ ...planner, workouts });
const ids = (workouts: Workout[]) => workouts.map(({ id }) => id);

it('a new workout takes the exercises of the last one without reps', () => {
  const workout = newWorkout(planner, 'w', TODAY);
  expect(workout.items.map((i) => i.exercise)).toEqual(
    pastWorkouts(planner)[0]?.items.map((i) => i.exercise),
  );
  const sets = workout.items.flatMap((i) => i.sets);
  expect(sets).not.toHaveLength(0);
  for (const set of sets)
    expect(set).toMatchObject({ reps: null, loadKg: null, completed: false });
  expect(new Set(sets.map(({ id }) => id)).size).toBe(sets.length);
});

it('a finished one marks the habit, the skill step and the linked task', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    items: [
      itemOf('Pull-ups', 'Pull-ups', [10, null, 8]),
      itemOf('Dips', 'Dips', [null, null, null]),
    ],
  });
  expect(next.workouts.find((w) => w.id === 'w')).toMatchObject({
    done: true,
    items: [{ exercise: 'Pull-ups', sets: [{ reps: 10 }, { reps: 8 }] }],
  });
  expect(next.marks[TODAY]?.gym).toBe(1);
  expect(findSkill(next, 'pullups')?.steps.every((s) => s.done)).toBe(true);
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(true);
});

it('a task with a goal stays open without the result', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    taskId: 'd',
    items: [itemOf('Pull-ups', 'Pull-ups', [6])],
  });
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(false);
});

it('works out the average weight and removes an entry', () => {
  const empty = { ...planner, weights: {} };
  expect(weightAverage(empty, TODAY)).toBeNull();
  const two = setWeight(setWeight(empty, TODAY, 80), '2026-12-20', 82);
  expect(weightAverage(two, TODAY)).toBe(81);
  expect(setWeight(two, TODAY, null).weights).toEqual({ '2026-12-20': 82 });
});

it('goes on with an unfinished workout, whatever the order of the list', () => {
  const draft = workout('draft', '2026-12-20', { done: false });
  const morning = workout('morning', TODAY);
  const evening = workout('evening', TODAY);
  for (const list of [
    [draft, morning, evening],
    [morning, evening, draft],
  ])
    expect(currentWorkout(withWorkouts(...list), TODAY)?.id).toBe('draft');
  expect(currentWorkout(withWorkouts(morning, evening), TODAY)?.id).toBe(
    'evening',
  );
  expect(
    currentWorkout(withWorkouts(workout('old', '2026-12-23')), TODAY),
  ).toBeUndefined();
});

it('does not start a second workout beside an unfinished one', () => {
  const started = startWorkout(withWorkouts(), 'one', TODAY);
  expect(ids(draftsOf(started))).toEqual(['one']);
  expect(startWorkout(started, 'two', TODAY)).toBe(started);
  const two = withWorkouts(
    workout('older', '2026-12-20', { done: false }),
    workout('newer', '2026-12-22', { done: false }),
  );
  expect(ids(draftsOf(two))).toEqual(['newer', 'older']);
});

it('changes a draft as it is stored and leaves a finished one alone', () => {
  const plan = withWorkouts(
    workout('draft', TODAY, { done: false }),
    workout('done', TODAY),
  );
  const rename = (w: Workout) => ({ ...w, name: 'Legs' });
  const next = changeDraft(changeDraft(plan, 'draft', rename), 'done', rename);
  expect(next.workouts.map(({ name }) => name)).toEqual(['Legs', 'Workout']);
  expect(changeDraft(plan, 'gone', rename).workouts).toEqual(plan.workouts);
});

it('finishes a workout once', () => {
  const draft = { ...workout('w', TODAY, { done: false }), name: ' ' };
  const once = finishWorkout(withWorkouts(draft), draft);
  expect(once.workouts[0]).toMatchObject({ name: 'Workout', done: true });
  expect(finishWorkout(once, { ...draft, items: [] })).toBe(once);
});

it('corrects a finished workout without finishing it again', () => {
  const before = workout('own-workout', TODAY);
  const plan = { ...withWorkouts(before), example: false };
  const next = correctWorkout(plan, before, {
    ...before,
    name: ' Legs ',
    items: [
      itemOf('Pull-ups', 'Pull-ups', [null, 10]),
      itemOf('Dips', 'Dips', [null]),
    ],
  });
  expect(next.workouts).toEqual([
    {
      ...before,
      name: 'Legs',
      items: [
        {
          id: 'Pull-ups',
          exerciseId: 'pull-ups',
          exercise: 'Pull-ups',
          sets: [{ id: 'Pull-ups-1', reps: 10, loadKg: null, completed: true }],
        },
      ],
    },
  ]);
  expect({ ...next, workouts: [] }).toEqual({ ...plan, workouts: [] });
  expect(eventsBetween(plan, next)).toEqual([]);
});

it('does not write over what another tab has stored', () => {
  const before = workout('w', TODAY);
  const plan = withWorkouts({ ...before, minutes: 50 });
  const mine = { ...before, name: 'Legs' };
  expect(correctWorkout(plan, before, mine)).toBe(plan);
  expect(correctWorkout(withWorkouts(), before, mine).workouts).toEqual([]);
  expect(correctWorkout(withWorkouts(), undefined, mine).workouts).toEqual([
    mine,
  ]);
});

it('looks through the journal by name, exercise and period', () => {
  const plan = withWorkouts(
    workout('legs', '2026-12-01', {
      name: 'Legs',
      items: [itemOf('Squats', 'Squats', [20])],
    }),
    workout('first', '2026-12-10', { name: 'Upper body' }),
    workout('second', '2026-12-10', {
      name: 'Upper body',
      items: [itemOf('dips', 'dips', [9])],
    }),
    workout('draft', TODAY, { name: 'Legs', done: false }),
  );
  const all = { name: '', exercise: '', from: null };
  const find = (filter: Partial<JournalFilter>) =>
    ids(journalOf(plan, { ...all, ...filter }));
  expect(find({})).toEqual(['second', 'first', 'legs']);
  expect(find({ name: ' LEG' })).toEqual(['legs']);
  expect(find({ exercise: 'dips' })).toEqual(['second', 'first']);
  expect(find({ from: '2026-12-10' })).toEqual(['second', 'first']);
  expect(find({ from: '2026-12-02', name: 'legs' })).toEqual([]);
  expect(pastExercises(plan)).toEqual([
    { id: 'dips', name: 'Dips' },
    { id: 'squats', name: 'Squats' },
  ]);
});

it('finishes nothing without a set that was done', () => {
  const [item] = [itemOf('Dips', 'Dips', [15])];
  const draft = workout('w', TODAY, {
    done: false,
    items: [
      { ...item, sets: item.sets.map((s) => ({ ...s, completed: false })) },
    ],
  });
  const plan = withWorkouts(draft);
  expect(finishWorkout(plan, draft)).toBe(plan);
  expect(finishWorkout(plan, markFilled(draft)).workouts[0]?.done).toBe(true);
  const done = workout('w', TODAY);
  const finished = withWorkouts(done);
  expect(correctWorkout(finished, done, { ...done, items: [] })).toBe(finished);
});
