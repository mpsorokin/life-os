import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from './example.ts';
import { plannerError } from './check.ts';
import { PLAN_FORMAT, planText, readPlanner } from './migrate.ts';
import { itemOf } from '../growth/sets.ts';
import { findSkill } from '../growth/skills.ts';
import { isCourse } from '../growth/course.ts';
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
  expect(next?.goals.filter(({ id }) => !isCourse(id))).toEqual([]);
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

it('adds the journal of food to data of version 1.6, but not in place of a damaged one', () => {
  const next = readPlanner({
    ...planner,
    ingredients: undefined,
    foodLogs: undefined,
  });
  expect(next).toMatchObject({ ingredients: [], foodLogs: [] });
  expect(next?.tasks).toEqual(planner.tasks);
  expect(readPlanner({ ...planner, foodLogs: {} })).toBeNull();
});

it('adds meals and targets to data of version 1.7, whose entries stay', () => {
  const per100 = { kcal: 200, protein: 10, fat: 8, carbs: 22 };
  const log = {
    ...{ id: 'x', kind: 'ingredient', day: '2026-12-24', grams: 50 },
    ...{ ingredientId: 'bar', name: 'Bar', per100 },
  };
  const plan = {
    ...planner,
    foodLogs: [log],
    meals: undefined,
    foodTargets: undefined,
  };
  expect(readPlanner({ format: 4, plan })).toMatchObject({
    meals: [],
    foodTargets: {},
    foodLogs: [log],
  });
  for (const part of [{ meals: {} }, { foodTargets: [] }])
    expect(readPlanner({ format: 4, plan: { ...plan, ...part } })).toBeNull();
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

describe('sets of version 0.24, which were only reps', () => {
  const workout = (id: string, done: boolean, ...sets: unknown[][]) => ({
    id,
    date: '2026-12-20',
    name: 'Workout',
    done,
    items: sets.map((reps) => ({ exercise: 'Dips', sets: reps })),
  });
  const old = {
    ...planner,
    workouts: [
      { ...workout('done', true, [10, null, 8]), minutes: 40 },
      workout('empty', false, [null, null], []),
      workout('part', false, [5, null]),
    ],
  };
  const set = (id: string, reps: number | null) => ({
    id,
    reps,
    loadKg: null,
    completed: reps !== null,
  });

  it('get ids, marks and no weight', () => {
    const next = readPlanner(old);
    expect(next?.workouts).toEqual([
      {
        ...{ id: 'done', date: '2026-12-20', name: 'Workout', done: true },
        minutes: 40,
        items: [
          {
            id: 'done-0',
            exerciseId: 'dips',
            exercise: 'Dips',
            sets: [
              set('done-0-0', 10),
              set('done-0-1', null),
              set('done-0-2', 8),
            ],
          },
        ],
      },
      {
        ...{ id: 'empty', date: '2026-12-20', name: 'Workout', done: false },
        items: [
          {
            id: 'empty-0',
            exerciseId: 'dips',
            exercise: 'Dips',
            sets: [set('empty-0-0', null), set('empty-0-1', null)],
          },
          { id: 'empty-1', exerciseId: 'dips', exercise: 'Dips', sets: [] },
        ],
      },
      {
        ...{ id: 'part', date: '2026-12-20', name: 'Workout', done: false },
        items: [
          {
            id: 'part-0',
            exerciseId: 'dips',
            exercise: 'Dips',
            sets: [set('part-0-0', 5), set('part-0-1', null)],
          },
        ],
      },
    ]);
    expect(next && plannerError(next)).toBeNull();
  });

  it('are converted the same way however often they are read', () => {
    const once = readPlanner(old);
    if (!once) throw new Error('not read');
    expect(readPlanner(old)).toEqual(once);
    expect(readPlanner(once)).toEqual(once);
    expect(readPlanner(JSON.parse(planText(once)))).toEqual(once);
  });

  it('keep what is no number, and a file with it is refused', () => {
    for (const bad of ['10', 8.5, true, -3]) {
      const next = readPlanner({
        ...old,
        workouts: [workout('bad', true, [5, bad])],
      });
      expect(next?.workouts[0]?.items[0]?.sets[1]?.reps).toBe(bad);
      expect(next && plannerError(next)).toContain('has a wrong “items”');
    }
  });
});

it('reads the plan only under the format it knows', () => {
  const stored = JSON.parse(planText(planner)) as object;
  expect(readPlanner(stored)).toEqual(JSON.parse(JSON.stringify(planner)));
  for (const format of [PLAN_FORMAT + 1, 2, 3.5, '3', null])
    expect(readPlanner({ ...stored, format })).toBeNull();
  expect(readPlanner({ ...stored, format: 3 })).not.toBeNull();
  // A tab of version 0.24 looks for these at the top, so it does not take the plan.
  expect(stored).not.toHaveProperty('tasks');
  expect(stored).not.toHaveProperty('workouts');
});

describe('exercises of version 0.25, which were only names', () => {
  const item = (id: string, exercise: string) => ({
    ...itemOf(id, exercise, [5]),
    exerciseId: undefined,
  });
  const old = {
    format: 3,
    plan: {
      ...planner,
      exercises: undefined,
      workouts: [
        {
          ...{ id: 'w', date: '2026-12-20', name: 'Workout', done: true },
          items: [
            item('a', ' PULLUPS '),
            item('b', 'Bench  Press'),
            item('c', 'abs'),
            item('d', 'Hummer'),
            item('e', 'ABS'),
            item('f', 'Incline bench press'),
          ],
        },
      ],
    },
  };

  it('are found in the catalogue, or go there under the same name', () => {
    const next = readPlanner(old);
    expect(
      next?.workouts[0]?.items.map((i) => [i.exerciseId, i.exercise]),
    ).toEqual([
      ['pull-ups', ' PULLUPS '],
      ['bench-press', 'Bench  Press'],
      ['own:abs', 'abs'],
      ['own:hummer', 'Hummer'],
      ['own:abs', 'ABS'],
      ['own:incline bench press', 'Incline bench press'],
    ]);
    // Nobody has said what is trained by them.
    expect(next?.exercises.map((e) => [e.id, e.name, e.muscle])).toEqual([
      ['own:abs', 'abs', null],
      ['own:hummer', 'Hummer', null],
      ['own:incline bench press', 'Incline bench press', null],
    ]);
    expect(next && plannerError(next)).toBeNull();
  });

  it('get the same ids however often they are read', () => {
    const once = readPlanner(old);
    if (!once) throw new Error('not read');
    expect(readPlanner(old)).toEqual(once);
    expect(readPlanner(JSON.parse(planText(once)))).toEqual(once);
  });

  it('come back from the workouts when they are not in the app any more', () => {
    const [workout] = planner.workouts;
    if (!workout) throw new Error('the example has changed');
    const gone = { ...itemOf('i', 'Old machine', [5]), exerciseId: 'gone' };
    const next = readPlanner({
      ...planner,
      workouts: [{ ...workout, items: [gone] }],
    });
    expect(next?.workouts[0]?.items).toEqual([gone]);
    expect(next?.exercises).toMatchObject([
      { id: 'gone', name: 'Old machine' },
    ]);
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
    rules: habit.rules.map((rule) => ({
      ...rule,
      unit: rule.unit && old(rule.unit),
    })),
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
          items: [itemOf('i', old('Pull-ups'), [5])],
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
