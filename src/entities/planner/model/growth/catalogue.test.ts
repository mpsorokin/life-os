import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { readPlanner } from '../data/migrate.ts';
import type { ExerciseDefinition, Planner, Workout } from '../types.ts';
import {
  archiveExercise,
  builtInId,
  canRemove,
  exercisesNamed,
  exercisesOf,
  findExercise,
  nameKey,
  namesOf,
  removeExercise,
  saveExercise,
  takenName,
  withExercises,
} from './catalogue.ts';
import { exerciseLog, findExercises } from './exercises.ts';
import {
  changeDraft,
  correctWorkout,
  finishWorkout,
  newWorkout,
  previousOf,
  startWorkout,
} from './gym.ts';
import { isProved } from './results.ts';
import { itemOf, newItem } from './sets.ts';

const TODAY = '2026-12-24';
const planner: Planner = { ...examplePlanner(TODAY), workouts: [] };

const own = (id: string, name: string, more = {}): ExerciseDefinition => ({
  ...{ id, name, aliases: [], muscle: null, measure: 'reps' },
  ...more,
});
const workout = (id: string, date: string, ...items: Workout['items']) => ({
  ...{ id, date, name: 'Workout', done: true },
  items,
});
const rename = (plan: Planner, id: string, name: string) => {
  const exercise = findExercise(plan, id);
  if (!exercise) throw new Error('not there');
  return saveExercise(plan, { ...exercise, name });
};
const idsOf = (plan: Planner, name: string) =>
  exercisesNamed(plan, name).map(({ id }) => id);

describe('the built-in exercises', () => {
  const all = exercisesOf(planner);

  it('have names and ids of their own', () => {
    const keys = all.flatMap((e) => namesOf(e).map(nameKey));
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
  });

  it('are not taken for made-up entries', () => {
    const changed = archiveExercise(planner, 'dips', true);
    expect(cleanStart(changed, TODAY).exercises).toEqual(changed.exercises);
  });
});

describe('a name', () => {
  it('is the same in another case, with other spaces and in another spelling', () => {
    for (const name of ['pullups', ' Pull-ups ', 'PULL   UPS', 'Pull\u00a0ups'])
      expect(builtInId(name), name).toBe('pull-ups');
  });

  it('that only looks like another one is an exercise of its own', () => {
    expect(builtInId('Bench press')).toBe('bench-press');
    expect(builtInId('Incline bench press')).toBe('own:incline bench press');
    expect(builtInId('Press')).toBe('own:press');
  });

  it('of two exercises chooses neither of them', () => {
    // Two tabs have made them apart from each other.
    const two = {
      ...planner,
      exercises: [own('x', 'Row'), own('y', 'Rows', { aliases: ['row'] })],
    };
    expect(idsOf(two, 'ROW')).toEqual(['x', 'y']);
    const old = { ...itemOf('i', 'Row', [5]), exerciseId: undefined };
    const next = readPlanner({
      ...two,
      workouts: [{ ...workout('w', TODAY), items: [old] }],
    });
    expect(next?.workouts[0]?.items[0]).toMatchObject({
      exerciseId: 'own:row',
      exercise: 'Row',
    });
    expect(
      findExercises(two, 'row').map((f) => [f.exercise.id, f.isExact]),
    ).toEqual([
      ['x', true],
      ['y', true],
      ['barbell-row', false],
      ['seated-cable-row', false],
    ]);
  });
});

describe('changing an exercise', () => {
  it('keeps the old name as another one', () => {
    const once = rename(planner, 'bench-press', '  Barbell   bench ');
    expect(findExercise(once, 'bench-press')).toMatchObject({
      name: 'Barbell bench',
      aliases: ['Bench press'],
      muscle: 'chest',
    });
    expect(idsOf(once, 'bench press')).toEqual(['bench-press']);
    // And back: a name is not its own alias.
    const back = rename(once, 'bench-press', 'Bench Press');
    expect(findExercise(back, 'bench-press')).toMatchObject({
      name: 'Bench Press',
      aliases: ['Barbell bench'],
    });
  });

  it('does not take a name of another one', () => {
    expect(rename(planner, 'bench-press', 'pullups')).toBe(planner);
    expect(rename(planner, 'bench-press', ' ')).toBe(planner);
    const alias = own('x', 'Row', { aliases: ['Rowing', 'DIPS'] });
    expect(saveExercise(planner, alias)).toBe(planner);
    expect(takenName(planner, ['Row', ' DIPS '], 'x')).toMatchObject({
      name: 'DIPS',
      exercise: { id: 'dips' },
    });
    expect(takenName(planner, ['dips'], 'dips')).toBeNull();
    // An archived one still has its name.
    const archived = archiveExercise(planner, 'dips', true);
    expect(saveExercise(archived, own('x', 'dips'))).toBe(archived);
  });

  it('gives the shared name away when one of two is renamed', () => {
    const two = {
      ...planner,
      exercises: [own('x', 'Row'), own('y', 'Row')],
    };
    const next = rename(two, 'y', 'Row machine');
    expect(findExercise(next, 'y')?.aliases).toEqual([]);
    expect(idsOf(next, 'row')).toEqual(['x']);
  });

  it('puts each of its names down once', () => {
    const next = saveExercise(
      planner,
      own('x', 'Row', { aliases: ['Rows', ' rows ', '', 'row', 'T-row'] }),
    );
    expect(findExercise(next, 'x')?.aliases).toEqual(['rows', 'T-row']);
  });

  it('deletes only an own one without workouts', () => {
    const plan = saveExercise(planner, own('x', 'Row'));
    expect(canRemove(plan, 'dips')).toBe(false);
    expect(findExercise(removeExercise(plan, 'x'), 'x')).toBeUndefined();
    const item = newItem('i', { id: 'x', name: 'Row' });
    const draft = { ...workout('w', TODAY, item), done: false };
    const used = { ...plan, workouts: [draft] };
    expect(removeExercise(used, 'x')).toBe(used);
  });
});

describe('workouts', () => {
  const ten = itemOf('i', 'Pull-ups', [10]);

  it('keep the step and the old name after a rename and in the archive', () => {
    const done = finishWorkout(planner, {
      ...workout('w', TODAY, ten),
      done: false,
    });
    expect(isProved(done, 'pullups', 'pullups-1')).toBe(true);
    const next = archiveExercise(
      rename(done, 'pull-ups', 'Chin over the bar'),
      'pull-ups',
      true,
    );
    expect(isProved(next, 'pullups', 'pullups-1')).toBe(true);
    expect(next.workouts).toBe(done.workouts);
    expect(exerciseLog(next, 'pull-ups')).toHaveLength(1);
  });

  it('close a step under another name', () => {
    const renamed = rename(planner, 'pull-ups', 'Chins');
    const item = {
      ...newItem('i', { id: 'pull-ups', name: 'Chins' }),
      sets: ten.sets,
    };
    const next = finishWorkout(renamed, {
      ...workout('w', TODAY, item),
      done: false,
    });
    expect(isProved(next, 'pullups', 'pullups-1')).toBe(true);
  });

  it('put a new exercise into the catalogue when they are stored', () => {
    const plan = startWorkout(planner, 'own-w', TODAY);
    const row = newItem('i', { id: 'x', name: 'Row' });
    const next = changeDraft(plan, 'own-w', (w) => ({ ...w, items: [row] }));
    expect(next.exercises).toEqual([own('x', 'Row')]);
    // Without anything new the list is the same one.
    expect(withExercises(next)).toBe(next);

    const before = workout('own-w', TODAY, ten);
    const done = { ...planner, workouts: [before] };
    const items = [itemOf('i', 'Plank', [60])];
    const corrected = correctWorkout(done, before, { ...before, items });
    expect(corrected.exercises).toMatchObject([{ id: 'own:plank' }]);
  });

  it('start with the names of today and without the archived ones', () => {
    const plan = {
      ...planner,
      workouts: [workout('w', '2026-12-20', ten, itemOf('d', 'Dips', [8]))],
    };
    const next = archiveExercise(
      rename(plan, 'dips', 'Bar dips'),
      'pull-ups',
      true,
    );
    expect(newWorkout(next, 'n', TODAY).items).toMatchObject([
      { id: 'n-0', exerciseId: 'dips', exercise: 'Bar dips' },
    ]);
  });
});

it('last time is before the workout, whatever it was called', () => {
  const press = (id: string, date: string, name: string, reps: number) =>
    workout(id, date, {
      ...itemOf(id, name, [reps]),
      exerciseId: 'bench-press',
    });
  const plan = {
    ...planner,
    workouts: [
      press('later', '2026-12-22', 'Bench press', 9),
      press('first', '2026-12-10', 'Press', 5),
      press('second', '2026-12-10', 'Bench press', 6),
      press('third', '2026-12-10', 'Bench press', 7),
    ],
  };
  const last = (w: Workout | undefined) =>
    w && previousOf(plan, w, 'bench-press')?.sets[0]?.reps;
  expect(last(plan.workouts[0])).toBe(7);
  // Written down later for a day in the past: nothing from after it
  expect(last(workout('new', '2026-12-15'))).toBe(7);
  expect(last(workout('new', '2026-12-10'))).toBe(7);
  expect(last(workout('new', '2026-12-09'))).toBeUndefined();
  // Of one day, only what was added before it
  expect(last(plan.workouts[2])).toBe(5);
  expect(last(plan.workouts[1])).toBeUndefined();
  expect(previousOf(plan, workout('new', TODAY), 'leg-press')).toBeUndefined();
});

it('looks for the best match, then for what was done lately', () => {
  const plan = saveExercise(
    {
      ...planner,
      workouts: [
        workout('a', '2026-12-01', itemOf('a', 'Leg Press', [5])),
        workout('b', '2026-12-10', itemOf('b', 'Dips', [5])),
        { ...workout('c', TODAY, itemOf('c', 'Shrugs', [5])), done: false },
      ],
    },
    own('x', 'Press', { aliases: ['\u0436\u0438\u043c'] }),
  );
  const names = (query: string) =>
    findExercises(plan, query).map(({ exercise }) => exercise.name);
  expect(names('press')).toEqual([
    'Press',
    'Leg Press',
    'Bench press',
    'Dumbbell Shoulder Press',
    'Incline Dumbbell Press',
    'Overhead Press',
  ]);
  expect(names('press leg')).toEqual(['Leg Press']);
  expect(names('\u0436\u0438\u043c')).toEqual(['Press']);
  expect(names('xyzzy')).toEqual([]);
  // All of them. An unfinished workout does not count.
  expect(names(' ').slice(0, 3)).toEqual(['Dips', 'Leg Press', 'Barbell Curl']);
  expect(findExercises(plan, '')[0]).toMatchObject({
    last: '2026-12-10',
    isExact: false,
  });
});
