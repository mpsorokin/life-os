import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from './example.ts';
import { readPlanner } from './migrate.ts';
import { findSkill } from '../growth/skills.ts';
import type { Planner } from '../types.ts';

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

it('gives the first templates to data of version 0.18', () => {
  const next = readPlanner({
    ...planner,
    templates: undefined,
    dayStarts: undefined,
  });
  expect(next?.templates).toEqual(planner.templates);
  expect(next?.dayStarts).toEqual({});
  // Who has deleted them all does not get them again.
  expect(readPlanner({ ...planner, templates: [] })?.templates).toEqual([]);
});

it('adds repeats to data of version 0.5', () => {
  const next = readPlanner({ ...planner, repeats: undefined });
  expect(next?.repeats).toEqual([]);
  expect(next?.tasks).toEqual(planner.tasks);
});

describe('the interview date of version 0.12', () => {
  const old = {
    ...planner,
    countdowns: undefined,
    example: false,
    interview: '2027-01-14',
  };

  it('becomes one countdown, however often it is read', () => {
    const once = readPlanner(old);
    expect(once?.countdowns).toEqual([
      {
        id: 'interview',
        title: 'Technical interview',
        date: '2027-01-14',
        time: null,
        days: [1, 2, 3, 4, 5, 6, 7],
      },
    ]);
    expect(once && 'interview' in once).toBe(false);
    expect(readPlanner(old)).toEqual(once);
    expect(readPlanner(once)).toEqual(once);
    // An older tab has written its date next to the new list.
    const mixed = readPlanner({ ...once, interview: '2027-02-01' });
    expect(mixed?.countdowns).toEqual(once?.countdowns);
  });

  it('leaves nothing if there was no date or it was deleted', () => {
    expect(readPlanner({ ...old, interview: null })?.countdowns).toEqual([]);
    const once = readPlanner(old);
    expect(readPlanner({ ...once, countdowns: [] })?.countdowns).toEqual([]);
  });

  it('goes away with the example it belongs to', () => {
    const next = readPlanner({ ...old, example: true });
    expect(next && cleanStart(next, '2026-12-24').countdowns).toEqual([]);
  });
});

it('does not take a damaged part for an empty one', () => {
  expect(readPlanner({ ...planner, goals: {} })).toBeNull();
  expect(readPlanner({ ...planner, invoices: null })).toBeNull();
  expect(readPlanner({ ...planner, notes: [] })).toBeNull();
});

it('does not accept anything else', () => {
  for (const raw of [null, 1, [], {}, { tasks: [], habits: [] }])
    expect(readPlanner(raw)).toBeNull();
});

describe('data of version 0.6, with built-in texts in another language', () => {
  const CYRILLIC = String.fromCodePoint(0x416);
  const old = (text: string) => `${CYRILLIC} ${text}`;
  const oldTrees = planner.trees.map((tree) => ({
    ...tree,
    name: old(tree.name),
    skills: tree.skills.map((skill) => ({
      ...skill,
      name: old(skill.name),
      note: old(skill.note),
      steps: skill.steps.map((step) => ({ ...step, text: old(step.text) })),
    })),
  }));
  const oldHabits = planner.habits.map((habit) => ({
    ...habit,
    name: old(habit.name),
    unit: habit.unit && old(habit.unit),
  }));
  const [task] = planner.tasks;
  const [workout] = planner.workouts;
  const [project] = planner.projects;
  if (!task || !workout || !project) throw new Error('the example has changed');
  const read = (parts: Partial<Planner>) => {
    const next = readPlanner({ ...planner, ...parts });
    if (!next) throw new Error('not read');
    return next;
  };

  it('brings them up to date, in own entries too', () => {
    const next = read({
      trees: oldTrees,
      habits: oldHabits,
      tasks: planner.tasks.map((t) => ({ ...t, title: old(t.title) })),
      workouts: [
        {
          ...workout,
          id: 'own',
          items: [{ exercise: old('Pull-ups'), sets: [5] }],
        },
      ],
      projects: [
        {
          ...project,
          id: 'own',
          name: old('Own'),
          columns: [{ id: 'todo', name: old('To do'), stage: 'todo' }],
        },
      ],
    });
    expect(next.trees).toEqual(planner.trees);
    expect(next.habits).toEqual(planner.habits);
    expect(next.tasks).toEqual(planner.tasks);
    expect(next.workouts[0]?.items[0]?.exercise).toBe('Pull-ups');
    expect(next.projects[0]?.name).toBe(old('Own'));
    expect(next.projects[0]?.columns?.[0]?.name).toBe('To do');
  });

  it('leaves renamed habits and tasks alone in newer data', () => {
    const own = {
      habits: oldHabits,
      tasks: [{ ...task, title: old('Own') }],
    };
    const next = read(own);
    expect(next.habits).toEqual(own.habits);
    expect(next.tasks).toEqual(own.tasks);
  });
});

it('converts the currency and the units of older data', () => {
  const stored = JSON.parse(JSON.stringify(planner)) as Planner;
  const [project] = planner.projects;
  const [invoice] = planner.invoices;
  if (!project || !invoice) throw new Error('the example has changed');
  const line = { id: '1', title: 'Work', quantity: 1, price: 100_00 };
  const next = readPlanner({
    ...stored,
    projects: [
      { ...project, currency: 'OLD', rate: 1 },
      { ...project, id: 'own', currency: 'OLD', rate: 70_00 },
      { ...project, id: 'euro', currency: 'EUR' },
    ],
    invoices: [
      {
        ...invoice,
        currency: 'OLD',
        lines: invoice.lines.map((l) => ({ ...l, price: 1 })),
      },
      {
        ...invoice,
        id: 'own',
        currency: 'OLD',
        lines: [
          { ...line, unit: '?' },
          { ...line, unit: '??' },
        ],
      },
    ],
  });
  expect(next?.projects.map((p) => [p.currency, p.rate])).toEqual([
    ['USD', project.rate],
    ['USD', 70_00],
    ['EUR', project.rate],
  ]);
  expect(next?.invoices[0]).toEqual(invoice);
  expect(next?.invoices[1]).toMatchObject({
    currency: 'USD',
    lines: [
      { ...line, unit: 'h' },
      { ...line, unit: 'pcs' },
    ],
  });
});
