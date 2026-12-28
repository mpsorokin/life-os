import { describe, expect, it } from 'vitest';
import {
  cleanStart,
  doneTimes,
  examplePlanner,
  findExercise,
  itemOf,
  plannerError,
  saveExercise,
  type Goal,
  type Plan,
  type PlanChange,
  type PlanEvent,
  type Planner,
  type Project,
  type Task,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { momentAt, toMinutes } from '@/shared/lib/index.ts';
import type { Filter } from './areas.ts';
import { dayReport } from './day.ts';
import { dayGantt } from './gantt.ts';
import { signed, minutesLabel } from './facts.ts';
import { forecastOf, goalReports } from './goals.ts';
import { gymReport, visitRows, visitsOf } from './gym.ts';
import { fourWeeks, meanWeight } from './lifestyle.ts';
import {
  bucketsOf,
  daysIn,
  isIn,
  isOneDay,
  periodOf,
  shifted,
} from './period.ts';
import { comparePlan, planReport } from './plan.ts';
import { readQuery } from './query.ts';
import {
  deadlinesIn,
  movesIn,
  overdueIn,
  tasksIn,
  weekdaysOf,
} from './tasks.ts';
import { timeReport } from './time.ts';

const MONDAY = '2027-01-11';
const SUNDAY = '2027-01-17';
const TODAY = '2027-01-20';
const WEEK = { from: MONDAY, to: SUNDAY };
const ALL: Filter = { project: null, dir: null };
const NONE = new Map<string, number>();
const at = (day: string, time = '12:00') => momentAt(day, toMinutes(time));

const empty: Planner = {
  ...cleanStart(examplePlanner(MONDAY), MONDAY),
  habits: [],
};
const project = (id: string, name: string): Project => ({
  id,
  name,
  client: '',
  color: '#000',
  rate: null,
  currency: 'USD',
  archived: false,
});
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id: `own-${id}`,
  title: id,
  date: '2027-01-12',
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const entry = (
  id: string,
  day: string,
  from: string,
  minutes: number,
  extra: Partial<TimeEntry> = {},
): TimeEntry => ({
  id,
  project: null,
  note: id,
  date: day,
  start: at(day, from),
  end: at(day, from) + minutes * 60_000,
  ...extra,
});
const plan = (extra: Partial<Plan> = {}): Plan => ({
  date: '2027-01-12',
  week: null,
  time: null,
  minutes: 60,
  due: null,
  ...extra,
});
const change = (
  id: string,
  day: string,
  events: PlanEvent[],
  extra: Partial<PlanChange> = {},
): PlanChange => ({ id, at: at(day), day, where: '', events, ...extra });
const FIRST = change('first', '2026-12-01', []);

const compare = (planner: Planner, changes: PlanChange[], range = WEEK) => {
  const since = changes[0]?.day ?? null;
  const report = planReport(
    planner,
    changes,
    since,
    range,
    ALL,
    doneTimes(changes),
  );
  return { report, ...comparePlan(report, timeReport(planner, range, ALL)) };
};

describe('period', () => {
  const own = { from: MONDAY, to: MONDAY };

  it('compares an unfinished week with the same days of the week before', () => {
    expect(periodOf('week', TODAY, TODAY, own)).toMatchObject({
      from: '2027-01-18',
      to: '2027-01-20',
      end: '2027-01-24',
      before: { from: MONDAY, to: '2027-01-13' },
    });
  });

  it('compares periods of the same length', () => {
    for (const kind of [
      'day',
      '7',
      '30',
      '90',
      'week',
      'month',
      'year',
    ] as const)
      for (const day of ['2027-01-20', '2026-12-31', '2027-03-30']) {
        const period = periodOf(kind, day, '2027-03-30', own);
        expect(daysIn(period.before)).toBe(daysIn(period));
        expect(period.before.to < period.from).toBe(true);
      }
  });

  it('counts no days ahead and knows a period that has not begun', () => {
    expect(periodOf('month', TODAY, TODAY, own).to).toBe(TODAY);
    expect(periodOf('week', '2027-02-10', TODAY, own).ahead).toBe(true);
    expect(periodOf('7', '2027-02-10', TODAY, own)).toMatchObject({
      to: TODAY,
      ahead: false,
    });
  });

  it('goes back and forth by whole periods', () => {
    const month = periodOf('month', '2027-01-20', TODAY, own);
    expect(shifted(month, -1).day).toBe('2026-12-01');
    const days = periodOf('custom', TODAY, TODAY, WEEK);
    expect(shifted(days, -1)).toMatchObject({
      from: '2027-01-04',
      to: '2027-01-10',
    });
  });

  it('puts every day into one column', () => {
    for (const from of ['2027-01-01', '2026-11-05', '2026-02-10']) {
      const range = { from, to: '2027-01-20' };
      const buckets = bucketsOf(range);
      expect(buckets.length).toBeLessThanOrEqual(33);
      expect(buckets.reduce((sum, bucket) => sum + daysIn(bucket), 0)).toBe(
        daysIn(range),
      );
    }
  });

  it('takes the usual period for a damaged address', () => {
    const query = readQuery(
      new URLSearchParams('period=x&day=2027-02-31&dir=no&group=1&from=2'),
      TODAY,
    );
    expect(query).toMatchObject({
      period: '7',
      day: TODAY,
      dir: null,
      group: 'productivity',
    });
  });
});

describe('planned and actual time', () => {
  // The table of the specification: 59 h planned, 59 h 05 min spent
  const planner: Planner = {
    ...empty,
    projects: [
      project('w', 'Work'),
      project('i', 'Interview preparation'),
      project('p', 'Personal projects'),
    ],
    tasks: [
      task('work', { project: 'w', minutes: 40 * 60 }),
      task('interview', { project: 'i', minutes: 10 * 60 }),
      task('personal', { project: 'p', minutes: 5 * 60 }),
      task('gym', { dir: 'gym', minutes: 4 * 60 }),
    ],
    time: [
      entry('w1', '2027-01-11', '00:00', 20 * 60, { project: 'w' }),
      entry('w2', '2027-01-12', '00:00', 18 * 60 + 20, { project: 'w' }),
      entry('i1', '2027-01-13', '10:00', 6 * 60 + 45, { project: 'i' }),
      entry('p1', '2027-01-14', '08:00', 12 * 60 + 30, { project: 'p' }),
    ],
    workouts: [
      {
        id: 'own-w',
        date: '2027-01-15',
        name: 'Workout',
        done: true,
        items: [],
        minutes: 90,
      },
    ],
  };

  it('gives +5 minutes in total, though the areas differ by hours', () => {
    const { rows, total } = compare(planner, [FIRST]);
    const differences = Object.fromEntries(
      rows.map(({ area, plan: planned, actual }) => [
        area,
        signed(actual - planned, minutesLabel),
      ]),
    );
    expect(differences).toEqual({
      'project:w': '−1 h 40 min',
      'project:i': '−3 h 15 min',
      'project:p': '+7 h 30 min',
      'dir:gym': '−2 h 30 min',
    });
    expect(total.actual - total.plan).toBe(5);
  });

  it('leaves a workout that nobody measured unknown', () => {
    const { rows } = compare(
      {
        ...planner,
        workouts: planner.workouts.map((w) => ({ ...w, minutes: undefined })),
      },
      [FIRST],
    );
    expect(rows.find(({ area }) => area === 'dir:gym')).toMatchObject({
      actual: 0,
      unknown: 1,
    });
  });

  it('does not add a workout to the time tracked for it', () => {
    const report = timeReport(
      {
        ...planner,
        time: [entry('g', '2027-01-15', '18:00', 80, { task: 'own-gym' })],
      },
      WEEK,
      ALL,
    );
    expect(report.areas.get('dir:gym')?.minutes).toBe(80);
    expect(report.workouts[0]?.state).toBe('tracked');
  });

  it('knows by the task which of two workouts was tracked', () => {
    const DAY = '2027-01-15';
    const did = (id: string, minutes: number, taskId?: string) => ({
      ...{ id, minutes, date: DAY, name: id, done: true, items: [] },
      ...(taskId && { taskId }),
    });
    const report = (
      workouts: ReturnType<typeof did>[],
      ...time: TimeEntry[]
    ) => {
      const plan = {
        ...planner,
        workouts,
        time,
        tasks: [
          task('one', { dir: 'gym' }),
          task('two', { dir: 'gym' }),
          task('pass', { dir: 'gym' }),
        ],
      };
      const { areas, workouts: found } = timeReport(plan, WEEK, ALL);
      return [
        areas.get('dir:gym')?.minutes,
        ...found.map(({ state }) => state),
      ];
    };
    const tracked = (id: string, minutes: number, at = DAY) =>
      entry(id, at, '18:00', minutes, { task: `own-${id}` });
    const both = [did('a', 40, 'own-one'), did('b', 25)];
    expect(report(both, tracked('one', 40))).toEqual([
      65,
      'tracked',
      'counted',
    ]);
    // Another task of the gym is not the workout that knows its own.
    expect(report([did('a', 40, 'own-one')], tracked('pass', 10))).toEqual([
      50,
      'counted',
    ]);
    // Without a link two workouts or two tasks could be anything.
    expect(report([did('a', 40), did('b', 25)], tracked('pass', 40))).toEqual([
      105,
      'counted',
      'counted',
    ]);
    expect(
      report([did('a', 40)], tracked('one', 40), tracked('two', 5)),
    ).toEqual([85, 'counted']);
    expect(report([did('a', 40)], tracked('one', 40))).toEqual([40, 'tracked']);
  });

  it('keeps the estimate of the start and sets later tasks apart', () => {
    const changes = [
      FIRST,
      change('longer', '2027-01-13', [
        {
          kind: 'planned',
          task: 'own-work',
          from: plan({ minutes: 120 }),
          to: plan({ minutes: 180 }),
        },
      ]),
      change('new', '2027-01-13', [
        { kind: 'added', task: 'own-new', plan: plan(), stage: 'todo' },
      ]),
      // Put off to the next week, still a part of what was planned
      change('away', '2027-01-14', [
        {
          kind: 'planned',
          task: 'own-away',
          from: plan({ minutes: 30 }),
          to: plan({ date: '2027-01-19', minutes: 30 }),
        },
      ]),
    ];
    const { total, report } = compare(
      {
        ...empty,
        tasks: [
          task('work', { minutes: 180 }),
          task('new', { minutes: 45 }),
          task('away', { date: '2027-01-19', minutes: 30 }),
        ],
      },
      changes,
    );
    expect(report.source).toBe('all');
    expect(total).toMatchObject({ plan: 150, later: 45 });
  });

  it('remembers a deleted task by its last plan', () => {
    const removed: PlanEvent = {
      kind: 'removed',
      task: 'own-gone',
      title: 'Gone',
      dir: 'alg',
    };
    const added: PlanEvent = {
      kind: 'added',
      task: 'own-gone',
      plan: plan({ minutes: 50 }),
      stage: 'todo',
    };
    const known = compare(empty, [
      change('a', '2027-01-05', [added]),
      change('r', '2027-01-13', [removed]),
    ]);
    expect(known.rows).toMatchObject([{ area: 'dir:alg', plan: 50 }]);
    const lost = compare(empty, [
      change('a', '2027-01-05', []),
      change('r', '2027-01-13', [removed]),
    ]);
    expect(lost.rows).toEqual([]);
    expect(lost.report.lost).toBe(1);
  });

  it('counts a plan made in the review of that Monday from the start', () => {
    const finished = at(MONDAY, '09:00');
    const added = change('review', MONDAY, [
      { kind: 'added', task: 'own-new', plan: plan(), stage: 'todo' },
    ]);
    const changes = [FIRST, { ...added, at: finished + 20 }];
    const tasks = [task('new', { minutes: 60 })];
    expect(compare({ ...empty, tasks }, changes).total).toMatchObject({
      plan: 0,
      later: 60,
    });
    const review = {
      id: '2027-01-04',
      finished: { at: finished, next: MONDAY },
    } as Planner['reviews'][number];
    expect(
      compare({ ...empty, tasks, reviews: [review] }, changes).total,
    ).toMatchObject({ plan: 60, later: 0 });
  });

  it('says when only the current plan is known', () => {
    const { report, total } = compare({ ...empty, tasks: [task('a')] }, []);
    expect(report.source).toBe('none');
    expect(total).toMatchObject({ plan: 60, later: 0 });
  });
});

describe('time', () => {
  it('60 minutes with a focus of 25 are 60 of work and 25 of focus', () => {
    const start = at('2027-01-12', '10:10');
    const report = timeReport(
      {
        ...empty,
        time: [entry('e', '2027-01-12', '10:00', 60)],
        focus: [
          {
            id: 'own-f',
            date: '2027-01-12',
            minutes: 25,
            start,
            end: start + 25 * 60_000,
          },
        ],
      },
      WEEK,
      ALL,
    );
    expect(report.total).toBe(60);
    expect(report.areas.get('unassigned')).toEqual({ minutes: 60, focus: 25 });
    expect(report).toMatchObject({ focusTotal: 25, focusInside: 25 });
  });

  it('keeps a focus out of tracked time apart', () => {
    const report = timeReport(
      { ...empty, focus: [{ id: 'own-f', date: MONDAY, minutes: 25 }] },
      WEEK,
      ALL,
    );
    expect(report).toMatchObject({ total: 0, focusTotal: 25, focusInside: 0 });
  });

  it('divides an entry at midnight and at the edge of the period', () => {
    const planner = {
      ...empty,
      time: [entry('night', SUNDAY, '23:30', 90)],
    };
    expect(timeReport(planner, WEEK, ALL).total).toBe(30);
    const next = { from: '2027-01-18', to: '2027-01-24' };
    expect(timeReport(planner, next, ALL).total).toBe(60);
    const { hours } = timeReport(planner, { ...WEEK, to: next.to }, ALL);
    expect([hours[23], hours[0]]).toEqual([30, 60]);
  });

  it('names overlapping entries and the time without them', () => {
    const report = timeReport(
      {
        ...empty,
        time: [
          entry('a', MONDAY, '10:00', 60),
          entry('b', MONDAY, '10:40', 60),
          entry('c', MONDAY, '11:40', 30),
        ],
      },
      WEEK,
      ALL,
    );
    expect(report.clashes).toMatchObject([{ minutes: 20 }]);
    expect(report).toMatchObject({ total: 150, net: 130 });
  });

  it('leaves a running timer out and filters by the direction', () => {
    const planner = {
      ...empty,
      tasks: [task('alg', { dir: 'alg' })],
      time: [
        entry('a', MONDAY, '10:00', 60, { task: 'own-alg' }),
        entry('b', MONDAY, '12:00', 60),
        { ...entry('c', MONDAY, '14:00', 60), end: null },
      ],
    };
    expect(timeReport(planner, WEEK, ALL).total).toBe(120);
    expect(timeReport(planner, WEEK, { ...ALL, dir: 'alg' }).total).toBe(60);
  });
});

describe('tasks', () => {
  const tasks = [
    task('in', { date: '2027-01-12', done: true }),
    task('before', { date: '2027-01-05', done: true }),
    task('week', { date: null, week: MONDAY }),
  ];

  it('holds nothing of another period', () => {
    const planner = { ...empty, tasks };
    const ids = (range: typeof WEEK) =>
      tasksIn(planner, range, NONE, ALL).map((item) => item.task.id);
    expect(ids(WEEK)).toEqual(['own-in', 'own-week']);
    expect(ids({ from: '2027-01-04', to: '2027-01-10' })).toEqual([
      'own-before',
    ]);
  });

  it('invents no moment for a task that was done long ago', () => {
    const [item] = tasksIn({ ...empty, tasks }, WEEK, NONE, ALL);
    expect(item?.task.done).toBe(true);
    expect(item).not.toHaveProperty('doneAt');
    expect(deadlinesIn({ ...empty, tasks }, NONE, WEEK, ALL)).toEqual([]);
  });

  it('counts a move once, and not at all if it was undone', () => {
    const move = change('m1', '2027-01-12', [
      {
        kind: 'planned',
        task: 'own-in',
        from: plan(),
        to: plan({ date: '2027-01-14' }),
      },
    ]);
    const back: PlanEvent = {
      kind: 'planned',
      task: 'own-in',
      from: plan({ date: '2027-01-14' }),
      to: plan(),
    };
    const count = (...changes: PlanChange[]) =>
      movesIn({ ...empty, tasks }, changes, WEEK, ALL).length;
    expect(count(move, move)).toBe(1);
    expect(count(move, change('m2', '2027-01-12', [back]))).toBe(1);
    expect(
      count(move, change('m2', '2027-01-12', [back], { undoes: 'm1' })),
    ).toBe(0);
    // Another time of the same day is not a delay.
    const hour = change('m3', '2027-01-12', [
      {
        kind: 'planned',
        task: 'own-in',
        from: plan(),
        to: plan({ time: '10:00' }),
      },
    ]);
    expect(count(hour)).toBe(0);
  });

  it('compares a deadline with the moment the task was done', () => {
    const due = { date: '2027-01-13', time: '18:00' };
    const planner = {
      ...empty,
      tasks: [
        task('kept', { done: true, due }),
        task('late', { done: true, due }),
      ],
    };
    const times = new Map([
      ['own-kept', at('2027-01-13', '18:00')],
      ['own-late', at('2027-01-13', '18:02')],
    ]);
    expect(
      deadlinesIn(planner, times, WEEK, ALL).map(({ inTime }) => inTime),
    ).toEqual([true, false]);
  });

  it('lists an open task with a missed deadline once', () => {
    const planner = {
      ...empty,
      tasks: [
        task('a', { due: { date: '2027-01-13', time: null } }),
        task('b', { date: null, due: { date: '2027-01-14', time: null } }),
      ],
    };
    const planned = tasksIn(planner, WEEK, NONE, ALL);
    const now = new Date(at(TODAY));
    expect(
      overdueIn(planner, planned, WEEK, ALL, now).map(({ task: t }) => t.id),
    ).toEqual(['own-a', 'own-b']);
  });

  it('names no best day of the week without enough tasks', () => {
    expect(weekdaysOf([], { from: '2026-12-01', to: SUNDAY })).toBeNull();
  });
});

describe('a day in detail', () => {
  const DAY = '2027-01-12';
  const planner: Planner = {
    ...empty,
    tasks: [
      task('open', { project: 'site' }),
      task('unknown', { done: true }),
      task('second', { done: true, minutes: 30 }),
      task('first', { done: true, date: '2027-01-11' }),
      task('other', { done: true }),
      task('elsewhere', { date: '2027-01-13' }),
    ],
    projects: [project('site', 'Site')],
    time: [
      entry('a', DAY, '09:00', 40, { task: 'own-first' }),
      entry('b', DAY, '10:00', 20, { task: 'own-first' }),
      entry('c', '2027-01-11', '10:00', 15, { task: 'own-first' }),
      entry('d', DAY, '11:00', 25),
      entry('e', DAY, '12:00', 10, { task: 'own-deleted' }),
    ],
    focus: [{ id: 'f', date: DAY, minutes: 25, task: 'own-second' }],
  };
  const times = new Map([
    ['own-second', at(DAY, '18:00')],
    ['own-first', at(DAY, '10:30')],
    ['own-other', at('2027-01-14', '09:00')],
    ['own-elsewhere', at(DAY, '09:00')],
  ]);
  const report = dayReport(planner, DAY, times, ALL);

  it('lists done tasks by their moment, then the open ones', () => {
    expect(report.tasks.map(({ task: { title } }) => title)).toEqual([
      'first',
      'second',
      'other',
      'unknown',
      'open',
    ]);
    // Done on this day, though it was planned for the one before
    expect(report.tasks[0]).toMatchObject({
      planned: false,
      doneAt: at(DAY, '10:30'),
    });
    expect(report.tasks[3]).not.toHaveProperty('doneAt');
  });

  it('counts the time of this day alone and keeps focus apart', () => {
    const [first, second] = report.tasks;
    expect(first).toMatchObject({ spent: 60, focus: 0 });
    expect(second).toMatchObject({ spent: 0, focus: 25 });
    // An entry without a task or of a deleted one
    expect(report).toMatchObject({ total: 95, loose: 35 });
  });

  it('puts the day on the clock by the first hour of each task', () => {
    const { rows, from, to, missing } = dayGantt(
      {
        ...report,
        tasks: [
          ...report.tasks,
          ...dayReport(
            {
              ...empty,
              tasks: [task('late', { time: '00:30', night: true })],
            },
            DAY,
            NONE,
            ALL,
          ).tasks,
        ],
      },
      DAY,
    );
    expect(rows.map((row) => row.item?.task.title)).toEqual([
      'first',
      'second',
      'late',
      undefined, // time without a task
    ]);
    expect(rows[0]).toMatchObject({
      plan: null, // it stood on another day
      spent: [
        { start: 540, end: 580 },
        { start: 600, end: 620 },
      ],
      done: 630,
    });
    // After midnight it is still the same day.
    expect(rows[2]?.plan).toEqual({ start: 1470, end: 1530 });
    expect([from, to]).toEqual([540, 1560]);
    // 'other' was done on another day, 'unknown' and 'open' have no hour at all.
    expect(missing).toBe(3);
  });

  it('keeps the chart of a short day wide enough to read', () => {
    const times = new Map([['own-second', at(DAY, '23:10')]]);
    const one = { ...empty, tasks: [task('second', { done: true })] };
    const { from, to } = dayGantt(dayReport(one, DAY, times, ALL), DAY);
    expect([from, to]).toEqual([18 * 60, 24 * 60]);
  });

  it('follows the filters', () => {
    const { tasks, total } = dayReport(planner, DAY, times, {
      project: 'site',
      dir: null,
    });
    expect(tasks.map(({ task: { title } }) => title)).toEqual(['open']);
    expect(total).toBe(0);
  });

  it('is not what a week shows on its Monday', () => {
    const one = { from: MONDAY, to: MONDAY };
    const kinds = ['day', 'custom', 'week'] as const;
    expect(
      kinds.map((kind) => isOneDay(periodOf(kind, MONDAY, MONDAY, one))),
    ).toEqual([true, true, false]);
  });

  it('is opened for the day in the address', () => {
    const { period, day, own } = readQuery(
      new URLSearchParams(`period=day&day=${DAY}`),
      TODAY,
    );
    expect(periodOf(period, day, TODAY, own)).toMatchObject({
      from: DAY,
      to: DAY,
      before: { from: MONDAY, to: MONDAY },
    });
  });
});

describe('goals', () => {
  const goal: Goal = {
    id: 'own-goal',
    year: 2027,
    title: 'Read',
    why: '',
    color: '#000',
    steps: [],
    progress: { kind: 'numeric', target: 20, unit: 'books' },
    records: [
      { id: '1', date: '2026-12-28', value: 1 },
      { id: '2', date: '2027-01-04', value: 1 },
      { id: '3', date: '2027-01-11', value: 2 },
    ],
  };
  const forecast = (value: Goal, since: string | null = null) =>
    forecastOf({ ...empty, goals: [value] }, value, [], since, TODAY);

  it('divides what is left by the pace of a week', () => {
    // 4 books in 8 weeks, 16 are left: 32 weeks
    expect(forecast(goal)).toMatchObject({
      pace: 0.5,
      weeks: 8,
      date: '2027-09-01',
    });
  });

  it('gives no date without records or without a pace', () => {
    expect(forecast({ ...goal, records: goal.records?.slice(1) })).toBeNull();
    const value: Goal = {
      ...goal,
      progress: {
        kind: 'value',
        source: 'records',
        start: 80,
        target: 70,
        unit: 'kg',
      },
      records: goal.records?.map((record, i) => ({ ...record, value: 81 + i })),
    };
    expect(forecast(value)).toBeNull();
  });

  it('does not take unknown steps for zero', () => {
    const steps: Goal = {
      ...goal,
      progress: undefined,
      steps: [{ id: 's', text: 'Step', month: null, done: true }],
    };
    const [report] = goalReports(
      { ...empty, goals: [steps] },
      [],
      null,
      NONE,
      { ...WEEK, before: WEEK },
      ALL,
      TODAY,
    );
    expect(report).toMatchObject({ now: null, idle: 'unknown' });
  });
});

describe('lifestyle', () => {
  it('has no average without measurements', () => {
    const planner = {
      ...empty,
      weights: { '2027-01-12': 80, '2027-01-14': 82 },
    };
    expect(meanWeight(planner, WEEK)).toBe(81);
    expect(meanWeight(empty, WEEK)).toBeNull();
    expect(fourWeeks(planner, SUNDAY).map(({ weight }) => weight)).toEqual([
      81,
      null,
      null,
      null,
    ]);
  });

  const press = (id: string, date: string, loadKg: number | null) => ({
    id,
    date,
    name: '',
    done: true,
    items: [itemOf(`${id}-0`, 'Bench press', [8, 6], loadKg)],
  });
  const PERIOD = periodOf('week', MONDAY, TODAY, WEEK);

  it('compares the exercises of a period with the one before', () => {
    const planner = {
      ...empty,
      workouts: [
        press('old', '2026-12-01', 50),
        press('before', '2027-01-04', 40),
        press('first', MONDAY, 45),
        press('last', SUNDAY, 55),
        press('after', '2027-01-18', 90),
      ],
    };
    const { now, before, exercises } = gymReport(planner, PERIOD, 'load');
    expect(now).toMatchObject({
      days: 2,
      workouts: 2,
      sets: 4,
      volumeKg: 1400,
    });
    expect(before).toMatchObject({ workouts: 1, volumeKg: 560 });
    expect(exercises).toHaveLength(1);
    // 45 kg is no record next to the 50 kg of long ago, and later days do not count.
    expect(exercises[0]).toMatchObject({
      name: 'Bench press',
      now: { value: 55, workoutId: 'last' },
      before: { value: 40 },
      records: [{ workoutId: 'last', best: 50 }],
    });
    // Another name changes the label and not the comparison.
    const own = findExercise(planner, 'bench-press');
    const renamed =
      own && saveExercise(planner, { ...own, name: 'Flat press' });
    expect(
      gymReport({ ...planner, ...renamed }, PERIOD, 'load').exercises,
    ).toEqual(exercises.map((row) => ({ ...row, name: 'Flat press' })));
  });

  it('has no comparison with an empty period and no zero for no weight', () => {
    const planner = { ...empty, workouts: [press('a', MONDAY, null)] };
    const { now, before, exercises } = gymReport(planner, PERIOD, 'load');
    expect(before).toBeNull();
    expect(now).toMatchObject({ sets: 2, volumeKg: null });
    expect(exercises[0]).toMatchObject({
      now: null,
      before: null,
      reps: { value: 8 },
      records: [],
    });
  });

  it('counts sets by the main group, those without one apart', () => {
    const planner = {
      ...empty,
      workouts: [
        press('before', '2027-01-05', 40),
        {
          ...press('now', MONDAY, 40),
          items: [
            itemOf('x', 'Something', [5, 5, 5]),
            itemOf('y', 'Squats', [5]),
          ],
        },
      ],
    };
    expect(gymReport(planner, PERIOD, 'reps').muscles).toEqual([
      { muscle: 'legs', now: 1, before: 0 },
      { muscle: 'chest', now: 0, before: 2 },
      { muscle: null, now: 3, before: 0 },
    ]);
  });

  it('shows the visits by days, and several years apart', () => {
    const planner = {
      ...empty,
      workouts: [
        press('a', '2025-03-05', 40),
        press('b', '2027-01-12', 40),
        press('c', '2027-01-12', 40),
        { ...press('open', '2027-01-13', 40), done: false },
      ],
    };
    const [week, ...others] = visitsOf(planner, WEEK);
    expect(others).toEqual([]);
    expect(week?.days.map(({ workouts }) => workouts)).toEqual([
      0, 2, 0, 0, 0, 0, 0,
    ]);
    expect(visitRows(planner, WEEK)).toMatchObject([{ days: 1, workouts: 2 }]);
    // The years before the first workout are left out.
    const years = visitsOf(planner, { from: '2020-01-01', to: SUNDAY });
    expect(years.map(({ name, days }) => [name, days.length])).toEqual([
      ['2025', 365],
      ['2026', 365],
      ['2027', 17],
    ]);
    const leap = visitsOf(planner, { from: '2024-01-01', to: '2024-12-31' });
    expect(leap.map(({ name, days }) => [name, days.length])).toEqual([
      [null, 366],
    ]);
  });
});

it('the new fields pass the check of a backup', () => {
  const planner: Planner = {
    ...empty,
    focus: [
      { id: 'own-f', date: MONDAY, minutes: 25, task: 'x', start: 1, end: 2 },
    ],
    workouts: [
      {
        id: 'own-w',
        date: MONDAY,
        name: '',
        done: true,
        items: [],
        minutes: 60,
      },
    ],
  };
  expect(plannerError(planner)).toBeNull();
  expect(isIn(WEEK, MONDAY)).toBe(true);
});
