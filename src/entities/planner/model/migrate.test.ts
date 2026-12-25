import { expect, it } from 'vitest';
import { examplePlanner } from './example.ts';
import { readPlanner } from './migrate.ts';
import { findSkill } from './skills.ts';

const planner = examplePlanner('2026-12-24');

it('читает нынешний вид', () => {
  expect(readPlanner(JSON.parse(JSON.stringify(planner)))).toEqual(
    JSON.parse(JSON.stringify(planner)),
  );
});

it('переносит данные версии 0.1', () => {
  const [first] = planner.tasks;
  const old = {
    ...planner,
    trees: undefined,
    tasks: [{ ...first, step: { skill: 'arrays', index: 1 } }],
    steps: { arrays: [false, true] },
  };
  const next = readPlanner(old);
  expect(next?.tasks[0]?.step).toEqual({ skill: 'arrays', step: 'arrays-1' });
  expect(
    next &&
      findSkill(next, 'arrays')
        ?.steps.slice(0, 2)
        .map((s) => s.done),
  ).toEqual([false, true]);
  expect(next && 'steps' in next).toBe(false);
  expect(next?.weights).toEqual(planner.weights);
});

it('добавляет цели и фокус к данным версии 0.3', () => {
  const next = readPlanner({ ...planner, goals: undefined, focus: undefined });
  expect(next?.goals).toEqual([]);
  expect(next?.focus).toEqual([]);
  expect(next?.tasks).toEqual(planner.tasks);
});

it('добавляет проекты, время и счета к данным версии 0.4', () => {
  const next = readPlanner({
    ...planner,
    projects: undefined,
    time: undefined,
    invoices: undefined,
  });
  expect(next?.projects).toEqual([]);
  expect(next?.time).toEqual([]);
  expect(next?.invoices).toEqual([]);
  expect(next?.goals).toEqual(planner.goals);
});

it('добавляет повторы к данным версии 0.5', () => {
  const next = readPlanner({ ...planner, repeats: undefined });
  expect(next?.repeats).toEqual([]);
  expect(next?.tasks).toEqual(planner.tasks);
});

it('не принимает чужое', () => {
  for (const raw of [null, 1, [], {}, { tasks: [], habits: [] }])
    expect(readPlanner(raw)).toBeNull();
});
