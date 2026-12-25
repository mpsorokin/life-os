// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { eventsBetween } from '../data/history.ts';
import { applyRows, rowsBetween } from '../data/rows.ts';
import { exerciseLog, settleLoads, unclearLoads } from '../growth/exercises.ts';
import { saveExercise } from '../growth/catalogue.ts';
import { correctWorkout, removeWorkout, saveWorkout } from '../growth/gym.ts';
import { itemOf } from '../growth/sets.ts';
import type { Goal, Planner, Workout } from '../types.ts';
import { importGym, leftOf, takeBackImport } from './apply.ts';
import {
  compareGym,
  gymChoices,
  movedGoals,
  type GymChoices,
} from './compare.ts';
import { readGymFile, type GymFile } from './read.ts';

const TODAY = '2026-12-24';
const empty: Planner = {
  ...cleanStart(examplePlanner(TODAY), TODAY),
  exercises: [],
};

type Sets = [reps: number, weight?: number | null][];
const day = (date: string, exercises: Record<string, Sets>) => ({
  date,
  exercises: Object.entries(exercises).map(([name, sets]) => ({
    name,
    sets: sets.map(([reps, weight]) => ({ reps, weight })),
  })),
});
const file = (name: string, ...rows: unknown[]): GymFile =>
  readGymFile(name, JSON.stringify(rows), TODAY);

const MONDAY = day('2025-03-03', {
  'Bench press': [
    [8, 42.5],
    [6, 45],
  ],
  abs: [],
  pullups: [[10, 57]],
});
const FRIDAY = day('2025-03-07', { Hummer: [[12, 10]], Dips: [[9]] });
const one = file('pt1.json', MONDAY, FRIDAY);
const two = file(
  'pt2.json',
  FRIDAY,
  day('2025-03-10', { Dips: [[10]] }),
  day('2025-03-10', { Dips: [[12]] }),
);
const weights = file(
  'weight.json',
  { date: '2025-03-03', weight: 80.4 },
  { date: '2025-03-04', weight: 80.1 },
);

const NONE: GymChoices = { add: {}, weights: {}, exercises: {} };
const NOW = { id: 'own-batch', at: 1 };
const add = (
  planner: Planner,
  files: GymFile[],
  made: Partial<GymChoices> = {},
) => {
  const preview = compareGym(planner, files);
  const choices = gymChoices(planner, preview, { ...NONE, ...made });
  return importGym(planner, preview, choices, NOW);
};
// Without the ids, which are new every time
const contentOf = ({ workouts }: Planner) =>
  workouts.map(({ date, items, source }) => [
    ...[date, source?.key],
    items.map(({ exerciseId, exercise, sets }) => [
      ...[exerciseId, exercise],
      sets.map(({ reps, loadKg }) => [reps, loadKg]),
    ]),
  ]);

describe('a file', () => {
  it('is read as it is, without the exercises that have no sets', () => {
    expect(one.errors).toEqual([]);
    expect(one.gaps).toEqual(['Entry 1 (2025-03-03), exercise 2 (abs)']);
    expect(one.workouts.map(({ date }) => date)).toEqual([
      '2025-03-03',
      '2025-03-07',
    ]);
    expect(one.workouts[0]?.items).toEqual([
      {
        name: 'Bench press',
        sets: [
          { reps: 8, loadKg: 42.5 },
          { reps: 6, loadKg: 45 },
        ],
      },
      { name: 'pullups', sets: [{ reps: 10, loadKg: 57 }] },
    ]);
    expect(one.workouts[1]?.items[1]?.sets).toEqual([
      { reps: 9, loadKg: null },
    ]);
  });

  it('says where it is wrong', () => {
    const errorOf = (...rows: unknown[]) => file('x.json', ...rows).errors[0];
    const set = (raw: unknown) =>
      errorOf({
        date: '2025-03-03',
        exercises: [{ name: 'Dips', sets: [raw] }],
      });
    expect(readGymFile('x', '[{"date":', TODAY).errors[0]).toContain(
      'cut short',
    );
    expect(readGymFile('x', '{}', TODAY).errors[0]).toContain('not a list');
    expect(errorOf()).toContain('empty');
    expect(errorOf({ date: '2025-02-30', weight: 80 })).toContain('Entry 1');
    expect(errorOf({ date: '2027-01-01', weight: 80 })).toContain('ahead');
    expect(errorOf({ date: '2025-03-03', weight: '80' })).toContain('weight');
    expect(errorOf({ date: '2025-03-03', weight: 80, unit: 'lb' })).toContain(
      '“unit”',
    );
    expect(
      errorOf({ date: '2025-03-03', weight: 80, exercises: [] }),
    ).toContain('“weight”');
    for (const raw of [
      { reps: 0, weight: 5 },
      { reps: 7.5, weight: 5 },
      { reps: '8', weight: 5 },
      { reps: 8, weight: -1 },
      { reps: 8, weight: '5' },
      { weight: 5 },
      null,
    ])
      expect(set(raw)).toContain('exercise 1 (Dips), set 1');
  });

  it('has the same key whatever stands around it', () => {
    const keyOf = (name: string, sets: Sets) =>
      file('x', day('2025-03-03', { [name]: sets })).workouts[0]?.key;
    const key = keyOf('Bench press', [[8, 40]]);
    expect(keyOf(' bench  PRESS ', [[8, 40]])).toBe(key);
    expect(two.workouts[0]?.key).toBe(one.workouts[1]?.key);
    const others = [
      keyOf('Bench press', [[8, 0]]),
      keyOf('Bench press', [[8]]),
      keyOf('Bench press', [[40, 8]]),
      keyOf('Bench press', [
        [8, 40],
        [8, 40],
      ]),
      keyOf('Incline press', [[8, 40]]),
    ];
    expect(new Set([key, ...others]).size).toBe(6);
    // Stored on devices, so it must never become another one.
    expect(key).toMatchInlineSnapshot(`"2025-03-03:1mkz0lh-1tqp1u0"`);
  });
});

describe('the comparison', () => {
  it('counts one workout of two files once', () => {
    const preview = compareGym(empty, [one, two, weights]);
    expect(preview).toMatchObject({
      from: '2025-03-03',
      to: '2025-03-10',
      knownWorkouts: 1,
      knownWeights: 0,
      weightChoices: [],
    });
    expect(preview.workouts).toHaveLength(4);
    expect(preview.sameDay.map(({ workout }) => workout.date)).toEqual([
      '2025-03-10',
      '2025-03-10',
    ]);
    expect(preview.weights).toHaveLength(2);
    expect(
      preview.exercises.map(({ name, found, sets, loads }) => [
        ...[name, found.map(({ id }) => id).join(), sets],
        loads,
      ]),
    ).toEqual([
      ['Bench press', 'bench-press', 2, [42.5, 45]],
      ['Dips', 'dips', 3, null],
      ['Hummer', '', 1, [10, 10]],
      ['pullups', 'pull-ups', 1, [57, 57]],
    ]);
  });

  it('leaves out a damaged file as a whole', () => {
    const bad = file('bad.json', MONDAY, { date: 'soon', weight: 80 });
    expect(compareGym(empty, [bad]).workouts).toEqual([]);
    expect(compareGym(empty, [bad, two]).workouts).toHaveLength(3);
  });

  it('asks about a day that has a workout and about another weight', () => {
    const own: Workout = {
      id: 'own-w',
      date: '2025-03-07',
      name: 'Mine',
      done: true,
      items: [itemOf('own-w-0', 'Dips', [5])],
    };
    const planner = {
      ...saveWorkout(empty, own),
      weights: { '2025-03-03': 81, '2025-03-04': 80.1 },
    };
    const again = file('w2.json', { date: '2025-03-05', weight: 79 });
    const other = file('w3.json', { date: '2025-03-05', weight: 79.5 });
    const files = [one, weights, again, other];
    const preview = compareGym(planner, files);
    expect(preview.sameDay).toMatchObject([{ there: [{ id: 'own-w' }] }]);
    expect(preview.knownWeights).toBe(1);
    expect(preview.weightChoices).toEqual([
      { date: '2025-03-03', now: 81, offers: [80.4] },
      { date: '2025-03-05', now: null, offers: [79, 79.5] },
    ]);
    // By itself nothing is replaced and nothing is put beside the own one.
    const plain = add(planner, files);
    expect(plain.workouts.map(({ date }) => date)).toEqual([
      '2025-03-07',
      '2025-03-03',
    ]);
    expect(plain.weights).toEqual(planner.weights);

    const key = preview.sameDay[0]?.workout.key ?? '';
    const chosen = add(planner, files, {
      add: { [key]: true },
      weights: { '2025-03-03': 80.4, '2025-03-05': 79.5 },
    });
    expect(chosen.workouts).toHaveLength(3);
    expect(chosen.workouts[0]).toBe(planner.workouts[0]);
    expect(chosen.weights).toEqual({
      '2025-03-03': 80.4,
      '2025-03-04': 80.1,
      '2025-03-05': 79.5,
    });
    expect(chosen.imports[0]?.weights).toEqual({
      '2025-03-03': { was: 81, now: 80.4 },
      '2025-03-05': { was: null, now: 79.5 },
    });
  });

  it('knows a workout that was written down by hand', () => {
    const own: Workout = {
      id: 'own-w',
      date: '2025-03-07',
      name: 'Mine',
      done: true,
      items: [itemOf('a', 'Hummer', [12], 10), itemOf('b', 'Dips', [9])],
    };
    expect(compareGym(saveWorkout(empty, own), [one])).toMatchObject({
      knownWorkouts: 1,
      sameDay: [],
    });
  });

  it('asks which exercise it is if two have the name', () => {
    const twin = (id: string, name: string, alias: string) => ({
      ...{ id, name, aliases: [alias], muscle: null },
      measure: 'reps' as const,
    });
    const planner = {
      ...empty,
      exercises: [twin('x', 'A', 'Hummer'), twin('y', 'B', 'hummer')],
    };
    const preview = compareGym(planner, [one]);
    expect(gymChoices(planner, preview, NONE).exercises.hummer?.to).toBeNull();
    expect(() => add(planner, [one])).toThrow('Hummer');
    const next = add(planner, [one], {
      exercises: { hummer: { to: 'y', isClear: true } },
    });
    expect(exerciseLog(next, 'y')).toHaveLength(1);
    expect(next.exercises).toBe(planner.exercises);
  });
});

describe('an import', () => {
  const next = add(empty, [one, two, weights]);

  it('makes a plan that passes the check', () => {
    expect(plannerError(next)).toBeNull();
    expect(next.workouts).toHaveLength(4);
    expect(next.workouts[0]).toMatchObject({
      ...{ date: '2025-03-03', name: 'Workout', done: true },
      items: [
        { exerciseId: 'bench-press' },
        { exerciseId: 'pull-ups', exercise: 'pullups', loadUnclear: true },
      ],
    });
    expect(next.workouts[0]).not.toHaveProperty('minutes');
    expect(next.workouts[0]?.items[0]).not.toHaveProperty('loadUnclear');
    expect(next.exercises.map(({ id, name }) => [id, name])).toEqual([
      ['own:hummer', 'Hummer'],
    ]);
  });

  it('is the same in any order of the files, and brings nothing twice', () => {
    expect(contentOf(add(empty, [weights, two, one]))).toEqual(contentOf(next));
    expect(add(next, [two, weights, one])).toBe(next);
    const parts = add(add(empty, [two]), [one]);
    expect(contentOf(parts).length).toBe(4);
  });

  it('changes nothing but the workouts, the weights and the catalogue', () => {
    const changed = Object.keys(next).filter(
      (key) => next[key as keyof Planner] !== empty[key as keyof Planner],
    );
    expect(changed.sort()).toEqual([
      ...['exercises', 'imports', 'weights', 'workouts'],
    ]);
    const rows = rowsBetween(empty, next);
    expect(applyRows(empty, rows)).toEqual(next);
    expect(applyRows(next, rows)).toEqual(next);
  });

  it('is one event of the history, there and back', () => {
    const event = {
      ...{ kind: 'import', batch: 'own-batch', workouts: 4, weights: 2 },
      done: true,
    };
    expect(eventsBetween(empty, next)).toEqual([event]);
    expect(eventsBetween(next, takeBackImport(next, 'own-batch'))).toEqual([
      { ...event, done: false },
    ]);
  });

  it('does not bring back a workout that was corrected or renamed', () => {
    const [first] = next.workouts;
    if (!first) throw new Error('nothing was imported');
    const corrected = correctWorkout(next, first, {
      ...first,
      date: '2025-03-02',
      items: first.items.slice(0, 1),
    });
    expect(corrected).not.toBe(next);
    expect(compareGym(corrected, [one, two]).workouts).toEqual([]);
    const renamed = saveExercise(next, {
      ...{ id: 'own:hummer', name: 'Hammer curl', aliases: [], muscle: null },
      measure: 'reps',
    });
    expect(compareGym(renamed, [one, two]).workouts).toEqual([]);
  });

  it('moves the goals that count workouts', () => {
    const goal: Goal = {
      ...{ id: 'own-g', year: 2025, title: 'Train', why: '', color: '#000' },
      steps: [],
      progress: {
        ...{ kind: 'frequency', source: 'workouts', count: 'days' },
        ...{ target: 50, from: '2025-03-05', to: null },
      },
    };
    const planner = { ...empty, goals: [goal] };
    expect(movedGoals(planner, add(planner, [one, two]))).toEqual([
      { goal, was: 0, now: 2, total: 50 },
    ]);
  });

  it('counts its weights once they are settled', () => {
    expect(unclearLoads(next, 'pull-ups')).toBe(1);
    const settled = settleLoads(next, 'pull-ups');
    expect(unclearLoads(settled, 'pull-ups')).toBe(0);
    expect(unclearLoads(settled, 'own:hummer')).toBe(1);
    expect(plannerError(settled)).toBeNull();
    // It is no correction: taken back, everything goes.
    expect(takeBackImport(settled, 'own-batch')).toEqual(empty);
  });
});

describe('taking it back', () => {
  const planner = { ...empty, weights: { '2025-03-03': 81 } };
  const next = add(planner, [one, weights], {
    weights: { '2025-03-03': 80.4 },
  });
  const [first, second] = next.workouts;
  if (!first || !second) throw new Error('too few workouts');

  it('leads to the plan of before', () => {
    expect(takeBackImport(next, 'own-batch')).toEqual(planner);
    expect(takeBackImport(planner, 'own-batch')).toBe(planner);
  });

  it('leaves what was changed since, unless it has to go too', () => {
    const changed: Planner = {
      ...correctWorkout(next, second, { ...second, minutes: 60 }),
      weights: { ...next.weights, '2025-03-03': 80 },
    };
    const batch = changed.imports[0];
    if (!batch) throw new Error('no import');
    expect(leftOf(changed, batch)).toMatchObject({
      workouts: [{ id: first.id }],
      weights: ['2025-03-04'],
      changedWorkouts: [{ id: second.id }],
      changedWeights: [{ date: '2025-03-03', was: 81, kg: 80 }],
    });
    const kept = takeBackImport(changed, 'own-batch');
    expect(kept.workouts.map(({ id }) => id)).toEqual([second.id]);
    expect(kept.weights).toEqual({ '2025-03-03': 80 });
    expect(kept.exercises).toHaveLength(1); // the workout that stays has it
    expect(plannerError(kept)).toBeNull();
    expect(compareGym(kept, [one]).workouts).toHaveLength(1);
    expect(
      takeBackImport(changed, 'own-batch', [second.id, '2025-03-03']),
    ).toEqual(planner);
  });

  it('does not mind what was deleted since', () => {
    const less = removeWorkout(next, first.id);
    expect(takeBackImport(less, 'own-batch')).toEqual(planner);
  });
});
