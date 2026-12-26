import { describe, expect, it } from 'vitest';
import { archiveExercise, saveExercise } from '../growth/catalogue.ts';
import { logFood, saveIngredient } from '../growth/food.ts';
import { NO_TARGETS, setTargets } from '../growth/foodTargets.ts';
import { logMeal, saveMeal } from '../growth/meals.ts';
import { removeTask, saveTask } from '../planner.ts';
import type { Planner } from '../types.ts';
import { cleanStart, examplePlanner } from './example.ts';
import { applyRows, isNothing, rowsBetween } from './rows.ts';

const PLANNER = examplePlanner('2026-12-24');

const first = PLANNER.tasks[0];
if (!first) throw new Error('The example has no tasks');

it('has nothing to write when nothing has changed', () => {
  const none = { upsert: [], remove: [], order: {} };
  expect(rowsBetween(PLANNER, PLANNER)).toEqual(none);
  // The same rows in new lists
  const copy = { ...PLANNER, tasks: [...PLANNER.tasks] };
  expect(rowsBetween(PLANNER, copy)).toEqual(none);
  // The same content in new rows
  expect(rowsBetween(PLANNER, structuredClone(PLANNER))).toEqual(none);
});

it('writes only the rows that have changed', () => {
  const task = { ...first, title: 'New name' };
  expect(rowsBetween(PLANNER, saveTask(PLANNER, task))).toEqual({
    upsert: [{ table: 'tasks', key: [first.id], value: task }],
    remove: [],
    order: {},
  });
});

it('deletes what is gone, and an undo writes it back', () => {
  const task = { ...first, id: 'own' };
  const before = saveTask(PLANNER, task);
  const after = removeTask(before, 'own');
  const key = { table: 'tasks', key: ['own'] };
  expect(rowsBetween(before, after)).toEqual({
    upsert: [],
    remove: [key],
    order: {},
  });
  expect(rowsBetween(after, before)).toEqual({
    upsert: [{ ...key, value: task }],
    remove: [],
    order: {},
  });
  // The top three of the week lets go of its task in the same change.
  expect(rowsBetween(PLANNER, removeTask(PLANNER, 'b'))).toMatchObject({
    upsert: [{ table: 'priorities', value: ['k3'] }],
    remove: [{ table: 'tasks', key: ['b'] }],
  });
});

it('keeps a mark under its day and habit', () => {
  const before: Planner = { ...PLANNER, marks: { '2026-12-24': { water: 3 } } };
  const after: Planner = {
    ...PLANNER,
    marks: { '2026-12-24': { water: 4 }, '2026-12-25': { gym: 1 } },
  };
  expect(rowsBetween(before, after).upsert).toEqual([
    { table: 'marks', key: ['2026-12-24', 'water'], value: 4 },
    { table: 'marks', key: ['2026-12-25', 'gym'], value: 1 },
  ]);
  expect(rowsBetween(after, before).remove).toEqual([
    { table: 'marks', key: ['2026-12-25', 'gym'] },
  ]);
});

it('tells when only the order has changed', () => {
  const [a, b, ...rest] = PLANNER.tasks;
  if (!a || !b) throw new Error('The example has too few tasks');
  const swapped = { ...PLANNER, tasks: [b, a, ...rest] };
  expect(rowsBetween(PLANNER, swapped)).toEqual({
    upsert: [],
    remove: [],
    order: { tasks: swapped.tasks.map(({ id }) => id) },
  });
  // One less is not another order.
  expect(
    rowsBetween(PLANNER, { ...PLANNER, tasks: [b, ...rest] }).order,
  ).toEqual({});
});

const OATS = {
  id: 'own-oats',
  name: 'Oats',
  per100: { kcal: 370, protein: 13, fat: 7, carbs: 60 },
};

const PORRIDGE = {
  id: 'own-porridge',
  name: 'Porridge',
  servings: 2,
  items: [{ ingredientId: OATS.id, grams: 120 }],
};

describe('a change put into a plan', () => {
  const [a, b, ...rest] = PLANNER.tasks;
  if (!a || !b) throw new Error('The example has too few tasks');
  const own = { ...first, id: 'own', title: 'Own' };
  const versions: [string, Planner][] = [
    ['a new task', saveTask(PLANNER, own)],
    ['a new task in the middle', { ...PLANNER, tasks: [a, own, b, ...rest] }],
    ['a removal', removeTask(PLANNER, b.id)],
    ['another order', { ...PLANNER, tasks: [...rest, b, a] }],
    ['days', { ...PLANNER, marks: {}, notes: { '2026-12-24': 'x' } }],
    ['a goal of the week', { ...PLANNER, workoutGoal: 6 }],
    ['templates', { ...PLANNER, templates: PLANNER.templates.slice(1) }],
    [
      'a template of a workout',
      {
        ...PLANNER,
        workoutTemplates: [{ id: 'own-t', name: 'Upper', items: [] }],
      },
    ],
    [
      'the catalogue',
      saveExercise(archiveExercise(PLANNER, 'dips', true), {
        ...{ id: 'own-x', name: 'Row', aliases: [], muscle: 'back' },
        measure: 'reps',
      }),
    ],
    [
      'the start of a day',
      {
        ...PLANNER,
        dayStarts: {
          '2026-12-24': { template: 't', start: 690, until: 1380, off: [] },
        },
      },
    ],
    [
      'products and the journal of food',
      logFood(
        saveIngredient(PLANNER, OATS),
        { id: 'own-f', day: '2026-12-24', grams: 60 },
        OATS,
      ),
    ],
    [
      'meals, their entries and targets of a day',
      setTargets(
        logMeal(
          saveMeal(saveIngredient(PLANNER, OATS), PORRIDGE),
          { id: 'own-f', day: '2026-12-24', servings: 0.5 },
          PORRIDGE,
        ),
        '2026-12-21',
        { ...NO_TARGETS, kcal: 2000 },
      ),
    ],
    ['the end of the example', cleanStart(PLANNER, '2026-12-24')],
  ];
  it.each(versions)('leads to the new one and back: %s', (_, after) => {
    const there = rowsBetween(PLANNER, after);
    const back = rowsBetween(after, PLANNER);
    expect(isNothing(there)).toBe(false);
    expect(applyRows(PLANNER, there)).toEqual(after);
    expect(applyRows(applyRows(PLANNER, there), there)).toEqual(after);
    expect(applyRows(after, back)).toEqual(PLANNER);
  });

  it('keeps what another tab has done meanwhile', () => {
    const theirs = removeTask(saveTask(PLANNER, own), b.id);
    const renamed = saveTask(PLANNER, { ...a, title: 'Mine' });
    const moved = {
      ...renamed,
      tasks: [...rest, ...renamed.tasks.slice(0, 2)],
    };
    const both = applyRows(theirs, rowsBetween(PLANNER, moved));
    const ids = both.tasks.map(({ id }) => id);
    expect(ids).toContain('own');
    expect(ids).not.toContain(b.id);
    expect(ids.indexOf(a.id)).toBeGreaterThan(0);
    expect(both.tasks.find(({ id }) => id === a.id)?.title).toBe('Mine');
  });
});
