import { expect, it } from 'vitest';
import { examplePlanner } from './data/example.ts';
import { saveTask, toggleTask } from './planner.ts';
import { repeatTask } from './tasks/repeats.ts';
import { archiveExercise, saveExercise } from './growth/catalogue.ts';
import { searchPlanner } from './search.ts';
import type { Planner, Task } from './types.ts';
import { itemOf } from './growth/sets.ts';

const TODAY = '2026-12-24';
const empty: Planner = {
  ...examplePlanner(TODAY),
  tasks: [],
  repeats: [],
  projects: [],
  goals: [],
  trees: [],
  workouts: [],
  notes: {},
};
const task = (id: string, title: string, date: string | null): Task => ({
  id,
  title,
  date,
  time: null,
  dir: 'life',
  done: false,
});
const titles = (planner: Planner, query: string) =>
  searchPlanner(planner, query, TODAY).map(({ kind, title }) => [kind, title]);

it('finds tasks, projects, goals, skills and steps by their titles', () => {
  const planner: Planner = {
    ...empty,
    tasks: [task('t', 'Review the Redis notes', TODAY)],
    projects: [
      {
        id: 'p',
        name: 'Redis cache',
        client: '',
        color: '#000',
        rate: null,
        currency: 'EUR',
        archived: true,
      },
    ],
    goals: [
      {
        id: 'g',
        year: 2027,
        title: 'Know redis',
        why: '',
        color: '#000',
        steps: [{ id: 's', text: 'Set up Redis', month: 1, done: false }],
      },
    ],
    trees: [
      {
        id: 'tree',
        name: 'Backend',
        dir: 'front',
        skills: [
          {
            id: 'k',
            name: 'Redis',
            icon: 'database',
            note: '',
            requires: [],
            steps: [{ id: 'x', text: 'Read about redis', done: true }],
          },
        ],
      },
    ],
  };
  const found = searchPlanner(planner, ' REDIS ', TODAY);
  expect(found.map(({ kind, done }) => [kind, done])).toEqual([
    ['task', false],
    ['project', true],
    ['goal', false],
    ['goal-step', false],
    ['skill', true],
    ['skill-step', true],
  ]);
  expect(titles(planner, 'notes redis')).toEqual([
    ['task', 'Review the Redis notes'],
  ]);
});

it('an empty query and an unknown word find nothing', () => {
  const planner = examplePlanner(TODAY);
  expect(searchPlanner(planner, '  ', TODAY)).toEqual([]);
  expect(searchPlanner(planner, 'xyzzy', TODAY)).toEqual([]);
});

it('puts the nearest open tasks first and the latest done ones after them', () => {
  const planner = {
    ...empty,
    tasks: [
      task('a', 'Call no date', null),
      { ...task('b', 'Call old', '2026-12-01'), done: true },
      { ...task('c', 'Call recent', '2026-12-20'), done: true },
      task('d', 'Call later', '2027-01-10'),
      task('e', 'Call soon', '2026-12-26'),
    ],
  };
  expect(searchPlanner(planner, 'call', TODAY).map(({ id }) => id)).toEqual([
    'e',
    'd',
    'a',
    'c',
    'b',
  ]);
});

it('lists one coming occurrence of a repeating task', () => {
  const planner = repeatTask(
    saveTask(empty, task('t', 'Stand-up', TODAY)),
    task('t', 'Stand-up', TODAY),
    { unit: 'day', every: 1 },
    null,
    'r',
  );
  const ids = (p: Planner) =>
    searchPlanner(p, 'stand', TODAY).map(({ id, done }) => [id, done]);
  expect(ids(planner)).toEqual([[`r@${TODAY}`, false]]);
  expect(ids(toggleTask(planner, `r@${TODAY}`))).toEqual([
    ['r@2026-12-25', false],
    [`r@${TODAY}`, true],
  ]);
});

it('finds a note by its text and shows the part with the word', () => {
  const long = `${'before '.repeat(20)}the plumber\ncomes ${'after '.repeat(30)}`;
  const planner = {
    ...empty,
    notes: { '2026-12-20': 'Call the plumber', '2026-12-24': long },
  };
  const found = searchPlanner(planner, 'PLUMBER the', TODAY);
  expect(found.map(({ id }) => id)).toEqual(['2026-12-24', '2026-12-20']);
  expect(found[0]?.title).toMatch(/^…before .*the plumber comes after.*…$/);
  expect(found[0]?.title.length).toBeLessThan(130);
  expect(found[1]?.title).toBe('Call the plumber');
});

it('finds an exercise once, in the last workout with it', () => {
  const workout = (id: string, date: string, exercise: string) => ({
    id,
    date,
    name: 'Workout',
    done: true,
    items: [itemOf(exercise, exercise, [5])],
  });
  const planner = {
    ...empty,
    workouts: [
      workout('old', '2026-12-01', 'Squats'),
      workout('last', '2026-12-20', 'squats'),
      workout('other', '2026-12-22', 'Pull-ups'),
    ],
  };
  expect(searchPlanner(planner, 'squat', TODAY)).toMatchObject([
    { kind: 'exercise', workout: { id: 'last' } },
  ]);
});

it('finds an exercise by its former name, without a workout and archived', () => {
  const planner = archiveExercise(
    saveExercise(empty, {
      ...{ id: 'leg-press', name: 'Sled', aliases: [], muscle: 'legs' },
      measure: 'reps',
    }),
    'bench-press',
    true,
  );
  expect(searchPlanner(planner, 'press', TODAY)).toMatchObject([
    { id: 'bench-press', done: true, workout: undefined },
    { id: 'dumbbell-shoulder-press', done: false },
    { id: 'incline-dumbbell-press', done: false },
    { id: 'overhead-press', done: false },
    { id: 'leg-press', title: 'Sled', done: false },
  ]);
});
