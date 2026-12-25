import { describe, expect, it } from 'vitest';
import { examplePlanner } from './example.ts';
import { readPlanner } from './migrate.ts';
import { findSkill } from './skills.ts';
import type { Planner } from './types.ts';

const planner = examplePlanner('2026-12-24');

it('reads the current shape', () => {
  expect(readPlanner(JSON.parse(JSON.stringify(planner)))).toEqual(
    JSON.parse(JSON.stringify(planner)),
  );
});

it('converts data of version 0.1', () => {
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

it('adds goals and focus to data of version 0.3', () => {
  const next = readPlanner({ ...planner, goals: undefined, focus: undefined });
  expect(next?.goals).toEqual([]);
  expect(next?.focus).toEqual([]);
  expect(next?.tasks).toEqual(planner.tasks);
});

it('adds projects, time and invoices to data of version 0.4', () => {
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

it('adds repeats to data of version 0.5', () => {
  const next = readPlanner({ ...planner, repeats: undefined });
  expect(next?.repeats).toEqual([]);
  expect(next?.tasks).toEqual(planner.tasks);
});

it('does not accept anything else', () => {
  for (const raw of [null, 1, [], {}, { tasks: [], habits: [] }])
    expect(readPlanner(raw)).toBeNull();
});

describe('data of version 0.6, in Russian', () => {
  const [task, habit, workout, tree, project, invoice] = [
    planner.tasks[0],
    planner.habits[2],
    planner.workouts[0],
    planner.trees[1],
    planner.projects[0],
    planner.invoices[0],
  ];
  if (!task || !habit || !workout || !tree || !project || !invoice)
    throw new Error('the example has changed');
  const [skill] = tree.skills;
  const [step] = skill?.steps ?? [];
  if (!skill || !step) throw new Error('no skill');
  const read = (parts: Partial<Planner>) => {
    const next = readPlanner({ ...planner, ...parts });
    if (!next) throw new Error('not read');
    return next;
  };

  it('translates the built-in texts', () => {
    const next = read({
      tasks: [
        { ...task, title: 'Повторить замыкания и this' },
        { ...task, id: 'own', title: 'Оценить сложность пяти чужих решений' },
      ],
      habits: [{ ...habit, name: 'Вода', unit: 'стаканов' }],
      workouts: [
        {
          ...workout,
          id: 'own',
          name: 'Тренировка',
          items: [{ exercise: 'Подтягивания', sets: [5] }],
        },
      ],
      trees: [
        {
          ...tree,
          name: 'Алгоритмы',
          skills: [
            {
              ...skill,
              name: 'Сложность',
              note: 'Оценка времени и памяти.',
              steps: [
                { ...step, text: 'Оценить сложность пяти чужих решений' },
              ],
            },
          ],
        },
      ],
      projects: [
        {
          ...project,
          id: 'own',
          name: 'Свой',
          columns: [
            { id: 'todo', name: 'Сделать', stage: 'todo' },
            { id: 'done', name: 'Сдано', stage: 'done' },
          ],
        },
      ],
    });
    expect(next.tasks[0]?.title).toBe('Review closures and this');
    expect(next.habits[0]).toMatchObject({ name: 'Water', unit: 'glasses' });
    expect(next.workouts[0]).toMatchObject({
      name: 'Workout',
      items: [{ exercise: 'Pull-ups', sets: [5] }],
    });
    expect(next.trees[0]?.name).toBe('Algorithms');
    expect(next.trees[0]?.skills[0]).toEqual({ ...skill, steps: [step] });
    expect(next.projects[0]?.name).toBe('Свой');
    expect(next.projects[0]?.columns?.map((c) => c.name)).toEqual([
      'To do',
      'Сдано',
    ]);
  });

  it('leaves the own texts of the user alone', () => {
    const own = {
      tasks: [
        { ...task, id: 'own', step: undefined, title: 'Забрать посылку' },
        { ...task, title: 'Повторить this ещё раз' },
      ],
      habits: [
        { ...habit, name: 'Вода с лимоном', unit: 'кружек' },
        { ...habit, id: 'own', name: 'Вода', unit: null },
      ],
      time: [],
    };
    const next = read(own);
    expect(next.tasks.map((t) => t.title)).toEqual(
      own.tasks.map((t) => t.title),
    );
    expect(next.habits).toEqual(own.habits);
  });

  it('converts the units of invoices and keeps the rest of an own one', () => {
    const line = { id: '1', title: 'Макет главной', quantity: 1, price: 100 };
    const next = readPlanner({
      ...planner,
      invoices: [
        {
          ...invoice,
          id: 'own',
          lines: [
            { ...line, unit: 'ч' },
            { ...line, unit: 'шт' },
          ],
        },
      ],
    });
    expect(next?.invoices[0]?.lines).toEqual([
      { ...line, unit: 'h' },
      { ...line, unit: 'pcs' },
    ]);
  });
});
