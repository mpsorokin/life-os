// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { examplePlanner, summaryOf } from '@/entities/planner/index.ts';
import { changeDocument, readingStore } from '@/entities/reading/index.ts';
import { replaceAll, storedKeys } from '@/shared/lib/index.ts';

// theme.ts asks for the scheme of the system when it is loaded.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => {},
}));
type Module = typeof import('./backup.ts');
let backup: Module;
beforeAll(async () => {
  backup = await import('./backup.ts');
  await import('@/features/install-app/index.ts');
  await import('@/pages/today/model/weekFolded.ts');
  await import('@/pages/week/model/weekOpen.ts');
  await import('./restore.ts');
});
beforeEach(() => replaceAll({}));

const NOW = Date.parse('2026-12-24T12:00:00Z');
const plan = examplePlanner('2026-12-24');
const fileOf = (parts: Record<string, unknown> = {}) =>
  JSON.stringify({ ...backup.makeBackup([]), planner: plan, ...parts });

it('takes every stored value or leaves it out on purpose', () => {
  expect(storedKeys().sort()).toEqual(
    [...backup.BACKED_UP, ...backup.LEFT_OUT].sort(),
  );
});

it('reads back what it wrote', () => {
  const read = backup.readBackup(fileOf());
  expect(read.planner).toEqual(JSON.parse(JSON.stringify(plan)));
  expect(read.settings).toEqual(backup.makeBackup([]).settings);
  expect(read).toMatchObject({ example: true, timer: null, history: [] });
});

it('keeps the usual look of Today for a copy that does not name it', () => {
  const { today, ...settings } = backup.makeBackup([]).settings;
  expect(today.compact).toEqual(['desktop', 'phone']);
  const read = backup.readBackup(fileOf({ settings }));
  expect(read.settings.today.compact).toBeUndefined();
});

describe('refuses', () => {
  const error = (text: string) => {
    try {
      backup.readBackup(text);
    } catch (reason) {
      return (reason as Error).message;
    }
    return '';
  };
  it('what is not a whole backup', () => {
    expect(error(fileOf().slice(0, -20))).toContain('cut short');
    expect(error('{"tasks":[]}')).toContain('not a backup of Life OS');
    expect(error(fileOf({ planner: { tasks: [] } }))).toContain('missing');
    expect(error(fileOf({ planner: [] }))).toContain('cannot be');
    expect(error(fileOf({ planner: { ...plan, tasks: [{}] } }))).toContain(
      'Task 1',
    );
    expect(error(fileOf({ history: undefined }))).toContain('history');
    expect(error(fileOf({ created: 'today' }))).toContain('when it was made');
  });
  it('damaged parts that would look like empty ones', () => {
    const spoiled = (parts: Record<string, unknown>) =>
      error(fileOf({ planner: { ...plan, ...parts } }));
    expect(spoiled({ goals: {} })).toContain('“goals”');
    expect(spoiled({ goals: undefined })).toContain('“goals”');
    expect(spoiled({ notes: [] })).toContain('“notes”');
    expect(
      spoiled({ priorities: { '2026-12-21': ['a', 'a', 'a', 'a'] } }),
    ).toContain('“priorities”');
    expect(error(fileOf({ timer: { id: 'x' } }))).toContain('timer');
  });
  it('a format that never was', () => {
    for (const format of [0, 1.5, -1, '2'])
      expect(error(fileOf({ format }))).toContain('not a backup');
  });
  it('a newer format', () => {
    expect(error(fileOf({ format: 7, version: '9.1.0' }))).toContain('9.1.0');
  });
});

it('restores reading state and preserves it when importing an older backup', () => {
  changeDocument('news', {
    favorite: true,
    bookmarks: [{ label: 'Section', position: 0.5 }],
  });
  const snapshot = readingStore.get();
  const saved = backup.readBackup(fileOf());
  changeDocument('news', { favorite: false });
  const legacy = backup.readBackup(fileOf({ reading: undefined }));
  expect(
    JSON.parse(backup.valuesOf(legacy)[readingStore.key] ?? 'null'),
  ).toEqual(readingStore.get());
  expect(
    JSON.parse(backup.valuesOf(saved)[readingStore.key] ?? 'null'),
  ).toEqual(snapshot);
  expect(() =>
    backup.readBackup(fileOf({ reading: { documents: [] } })),
  ).toThrow('reading data');
});

it('takes a file from before the countdowns', () => {
  const old = {
    ...plan,
    countdowns: undefined,
    priorities: undefined,
    notes: undefined,
    interview: '2027-01-14',
  };
  const read = backup.readBackup(fileOf({ format: 1, planner: old }));
  expect(read.planner.countdowns).toMatchObject([
    { title: 'Technical interview', date: '2027-01-14' },
  ]);
  expect(read.planner).toMatchObject({ priorities: {}, notes: {} });
});

describe('sets', () => {
  const workout = {
    id: 'own',
    date: '2026-12-20',
    name: 'Legs',
    done: true,
    minutes: 40,
  };
  const read = (format: number, items: unknown) =>
    backup.readBackup(
      fileOf({
        format,
        planner: { ...plan, workouts: [{ ...workout, items }] },
      }),
    );
  const old = [{ exercise: 'Squats', sets: [10, null] }];

  it('of the first two formats are converted and stay so in the last', () => {
    for (const format of [1, 2]) {
      const first = read(format, old);
      expect(first.planner.workouts).toEqual([
        {
          ...workout,
          items: [
            {
              id: 'own-0',
              exerciseId: 'squats',
              exercise: 'Squats',
              sets: [
                { id: 'own-0-0', reps: 10, loadKg: null, completed: true },
                { id: 'own-0-1', reps: null, loadKg: null, completed: false },
              ],
            },
          ],
        },
      ]);
      const again = backup.readBackup(JSON.stringify(first));
      expect(again.format).toBe(6);
      expect(again.planner).toEqual(first.planner);
    }
  });

  it('that are damaged stop the restore', () => {
    const set = { id: 's', reps: 8, loadKg: 42.5, completed: true };
    const old3 = { id: 'i', exercise: 'Squats', sets: [set] };
    const item = { ...old3, exerciseId: 'squats' };
    expect(read(3, [old3]).planner.workouts[0]?.items).toEqual([item]);
    expect(read(4, [item]).planner.workouts[0]?.items).toEqual([item]);
    const wrong = [
      old,
      [item, item],
      [{ ...item, exerciseId: 5 }],
      [{ ...item, exerciseId: '' }],
      [{ ...item, sets: [set, set] }],
      ...[
        { reps: 8.5 },
        { reps: '8' },
        { reps: null },
        { reps: 0 },
        { loadKg: -5 },
        { loadKg: undefined },
        { completed: undefined },
        { id: '' },
      ].map((part) => [{ ...item, sets: [{ ...set, ...part }] }]),
    ];
    for (const items of wrong)
      expect(() => read(3, items)).toThrow('Workout 1 (Legs) has a wrong');
  });
});

it('takes a file from before the events, but not a damaged one', () => {
  const read = (events: unknown) =>
    backup.readBackup(fileOf({ planner: { ...plan, events } })).planner;
  expect(read(undefined).events).toEqual([]);
  expect(() => read({})).toThrow('“events”');
  expect(() => read([{ ...plan.events[0], time: '25:00' }])).toThrow(
    'Event 1 (Lunch with a friend) has a wrong “time”',
  );
});

it('takes a file from before the catalogue, but not a damaged one', () => {
  const read = (format: number, exercises: unknown) =>
    backup.readBackup(fileOf({ format, planner: { ...plan, exercises } }))
      .planner.exercises;
  expect(read(3, undefined)).toEqual([]);
  expect(() => read(4, undefined)).toThrow('“exercises”');
  expect(() => read(4, {})).toThrow('“exercises”');
  const own = {
    id: 'own-x',
    name: 'Row',
    aliases: ['Rows'],
    muscle: null,
    measure: 'reps',
  };
  expect(read(4, [own])).toEqual([own]);
  for (const part of [{ muscle: 'tail' }, { measure: 'km' }, { aliases: [1] }])
    expect(() => read(4, [{ ...own, ...part }])).toThrow();
  expect(() => read(4, [own, own])).toThrow('Exercise 2 (Row) is there twice');
});

it('takes a file from before the imports, but not a damaged one', () => {
  const read = (imports: unknown) =>
    backup.readBackup(fileOf({ planner: { ...plan, imports } })).planner
      .imports;
  expect(read(undefined)).toEqual([]);
  const batch = {
    id: 'own-i',
    at: 1,
    workouts: ['own-w'],
    weights: { '2025-12-01': { was: null, now: 73.9 } },
    exercises: ['own:abs'],
  };
  expect(read([batch])).toEqual([batch]);
  expect(() => read({})).toThrow('“imports”');
  expect(() => read([{ ...batch, weights: { soon: {} } }])).toThrow(
    'Gym import 1 has a wrong “weights”',
  );
});

it('takes a file from before the journal of food, but not a damaged one', () => {
  const read = (parts: Record<string, unknown>) =>
    backup.readBackup(fileOf({ planner: { ...plan, ...parts } })).planner;
  expect(read({ ingredients: undefined, foodLogs: undefined })).toMatchObject({
    ingredients: [],
    foodLogs: [],
  });
  const per100 = { kcal: 200, protein: 10, fat: 8, carbs: 22 };
  const product = { id: 'own-p', name: 'Bar', per100, archived: true };
  const log = {
    ...{ id: 'own-f', kind: 'ingredient', day: '2026-12-24', grams: 0.5 },
    ...{ ingredientId: 'own-p', name: 'Bar', per100 },
  };
  const both = { ingredients: [product], foodLogs: [log] };
  expect(read(both)).toMatchObject(both);
  const counts = new Map(summaryOf(read(both)).counts);
  expect(counts.get('Products')).toBe(1);
  expect(counts.get('Food entries')).toBe(1);

  expect(() => read({ ingredients: {} })).toThrow('“ingredients”');
  expect(() => read({ foodLogs: {} })).toThrow('“foodLogs”');
  for (const part of [{ fat: -1 }, { fat: null }, { fat: undefined }])
    expect(() =>
      read({ ingredients: [{ ...product, per100: { ...per100, ...part } }] }),
    ).toThrow('Product 1 (Bar) has a wrong “per100”');
  for (const part of [{ grams: 0 }, { grams: '5' }, { day: '2026-02-30' }])
    expect(() => read({ foodLogs: [{ ...log, ...part }] })).toThrow(
      'Food entry 1 (Bar) has a wrong',
    );
});

it('takes a file from before the meals, but not a damaged one', () => {
  const read = (parts: Record<string, unknown>, format = 5) =>
    backup.readBackup(fileOf({ format, planner: { ...plan, ...parts } }))
      .planner;
  const without = { meals: undefined, foodTargets: undefined };
  expect(read(without, 4)).toMatchObject({ meals: [], foodTargets: {} });
  expect(() => read(without)).toThrow('“meals” is missing');

  const per100 = { kcal: 200, protein: 10, fat: 8, carbs: 22 };
  const product = { id: 'own-p', name: 'Bar', per100 };
  const item = { ingredientId: 'own-p', grams: 100 };
  const meal = { id: 'own-m', name: 'Snack', servings: 2.5, items: [item] };
  const part = { ...item, name: 'Bar', per100, grams: 40 };
  const log = {
    ...{ id: 'own-f', kind: 'meal', day: '2026-12-24', servings: 0.5 },
    ...{ mealId: 'own-m', name: 'Snack', parts: [part] },
  };
  const targets = { kcal: 2000, protein: null, fat: 0, carbs: null };
  const all = {
    ...{ ingredients: [product], meals: [meal], foodLogs: [log] },
    foodTargets: { '2026-12-21': targets },
  };
  expect(read(all)).toMatchObject(all);
  const counts = new Map(summaryOf(read(all)).counts);
  expect(counts.get('Meals')).toBe(1);
  expect(counts.get('Changes of food targets')).toBe(1);

  for (const wrong of [
    { servings: 0 },
    { items: [] },
    { items: [item, item] },
    { items: [{ ...item, grams: 0 }] },
  ])
    expect(() => read({ meals: [{ ...meal, ...wrong }] })).toThrow(
      'Meal 1 (Snack) has a wrong',
    );
  for (const wrong of [
    { servings: '1' },
    { parts: [] },
    { parts: [{ ...part, per100: { ...per100, fat: null } }] },
    { kind: 'other' },
  ])
    expect(() => read({ foodLogs: [{ ...log, ...wrong }] })).toThrow(
      'Food entry 1 (Snack) has a wrong',
    );
  for (const wrong of [
    { 'some day': targets },
    { '2026-12-21': { ...targets, kcal: -1 } },
  ])
    expect(() => read({ foodTargets: wrong })).toThrow('“foodTargets”');
});

it('takes a file from before the reviews, but not a damaged one', () => {
  const read = (reviews: unknown) =>
    backup.readBackup(fileOf({ planner: { ...plan, reviews } })).planner;
  expect(read(undefined).reviews).toEqual([]);
  expect(() => read({})).toThrow('“reviews”');
  expect(() => read([{ id: '2026-12-21' }])).toThrow('Weekly review 1');
});

it('takes a file from before the templates, but not a damaged one', () => {
  const read = (parts: Record<string, unknown>) =>
    backup.readBackup(fileOf({ planner: { ...plan, ...parts } })).planner;
  expect(
    read({ templates: undefined, dayStarts: undefined }).templates,
  ).toEqual(plan.templates);
  expect(() => read({ templates: {} })).toThrow('“templates”');
  expect(() => read({ dayStarts: { today: {} } })).toThrow('“dayStarts”');
  const week = {
    ...{ id: 'w', kind: 'week', name: 'Week', results: [] },
    days: [null, null, null, null, null, null, null],
  };
  expect(read({ templates: [week] }).templates).toEqual([week]);
  expect(() => read({ templates: [{ ...week, days: [] }] })).toThrow(
    'Template 1 (Week) has a wrong “days”',
  );
  const [day] = plan.templates;
  expect(() => read({ templates: [{ ...day, items: [{ id: 'x' }] }] })).toThrow(
    'has a wrong “items”',
  );
});

it('takes a file from before the workout templates, but not a damaged one', () => {
  const read = (workoutTemplates: unknown, format = 4) =>
    backup.readBackup(
      fileOf({ format, planner: { ...plan, workoutTemplates } }),
    ).planner;
  expect(read(undefined).workoutTemplates).toEqual([]);
  const set = { id: 's', reps: 8, loadKg: 42.5 };
  const item = { id: 'i', exerciseId: 'gone', exercise: 'Row', sets: [set] };
  const upper = {
    id: 'own-t',
    name: 'Upper',
    category: 'upper',
    items: [item],
  };
  const planner = read([upper]);
  expect(planner.workoutTemplates).toEqual([upper]);
  // An exercise that is nowhere else comes back from the template.
  expect(planner.exercises).toMatchObject([{ id: 'gone', name: 'Row' }]);
  expect(planner.templates).toEqual(plan.templates);

  expect(() => read({})).toThrow('“workoutTemplates”');
  expect(() => read([null])).toThrow('Workout template 1 is damaged');
  for (const part of [{ category: 'arms' }, { items: [item, item] }])
    expect(() => read([{ ...upper, ...part }])).toThrow(
      'Workout template 1 (Upper) has a wrong',
    );
  for (const part of [{ reps: 0 }, { reps: 8.5 }, { loadKg: -1 }, { id: '' }])
    expect(() =>
      read([{ ...upper, items: [{ ...item, sets: [{ ...set, ...part }] }] }]),
    ).toThrow('has a wrong “items”');
});

it('puts defaults in place of wrong settings', () => {
  const { settings } = backup.readBackup(
    fileOf({ settings: { accent: 'none', profile: { name: 'Alex' } } }),
  );
  expect(settings.accent).toBe('brick');
  expect(settings.profile).toMatchObject({ name: 'Alex', units: 'kg' });
});

it('stops the timers at the moment of the copy', () => {
  const entry = {
    id: 'running',
    project: null,
    note: '',
    date: '2026-12-24',
    start: NOW - 30 * 60_000,
    end: null,
  };
  const read = backup.readBackup(
    fileOf({
      created: new Date(NOW).toISOString(),
      planner: { ...plan, time: [entry] },
      timer: { id: 'session', length: 25, left: 0, endsAt: NOW + 5 * 60_000 },
    }),
  );
  expect(backup.isRunning(read)).toBe(true);
  const stopped = backup.withTimersStopped(read);
  expect(backup.isRunning(stopped)).toBe(false);
  expect(stopped.planner.time[0]?.end).toBe(NOW);
  expect(stopped.planner.focus.at(-1)).toMatchObject({
    id: 'session',
    minutes: 20,
  });
  expect(backup.withTimersStopped(stopped)).toEqual(stopped);
});

describe('habits of a file from before their rules', () => {
  const old = (name: string, parts: Record<string, unknown> = {}) => ({
    ...{ id: name, name, color: '#000', days: [2, 4], target: 1 },
    ...{ unit: null, since: '2026-12-01', remind: '20:00', ...parts },
  });
  const marks = { '2026-12-08': { ' Gym ': 1 } };
  const read = (habits: unknown, format = 5) =>
    backup.readBackup(
      fileOf({
        format,
        planner: { ...plan, habits, marks, habitDays: undefined },
      }),
    ).planner;

  it('get one rule from their start and keep their marks', () => {
    const next = read([old('Water', { target: 8, unit: 'glasses' })]);
    expect(next.habits).toEqual([
      {
        ...{ id: 'Water', name: 'Water', color: '#000', remind: '20:00' },
        rules: [
          {
            ...{ from: '2026-12-01', days: [2, 4], target: 8 },
            ...{ unit: 'glasses', source: 'manual' },
          },
        ],
      },
    ]);
    expect(next.marks).toEqual(marks);
    expect(next.habitDays).toEqual({});
  });

  it('ask about the workouts and are not linked by a name', () => {
    for (const format of [1, 4, 5]) {
      const [gym] = read([old(' Gym ')], format).habits;
      expect(gym?.suggest).toBe('gym');
      expect(gym?.rules[0]?.source).toBe('manual');
    }
  });

  it('are refused if they are damaged', () => {
    expect(() => read([old('x', { days: 'all' })])).toThrow('“rules”');
    expect(() => read([old('x')], 6)).toThrow('“habitDays” is missing');
  });
});
