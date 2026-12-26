import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATIONS,
  type NotificationSettings,
} from '@/entities/account/index.ts';
import {
  cleanStart,
  examplePlanner,
  placeTask,
  setMark,
  toggleTask,
  type CalendarEvent,
  type Habit,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { momentAt, toMinutes } from '@/shared/lib/index.ts';
import {
  addressOf,
  alertsOf,
  dueAlerts,
  readOpened,
  wordsOf,
  type Alert,
} from './alerts.ts';

const DAY = '2026-12-24';
const NEXT = '2026-12-25';
const at = (day: string, time: string) => momentAt(day, toMinutes(time));
const empty: Planner = {
  ...cleanStart(examplePlanner(DAY), DAY),
  habits: [],
  trees: [],
};
const plan = (parts: Partial<Planner>): Planner => ({ ...empty, ...parts });
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  date: DAY,
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const event = (
  id: string,
  time: string,
  extra: Partial<CalendarEvent> = {},
): CalendarEvent => ({
  id,
  kind: 'event',
  title: id,
  date: DAY,
  time,
  end: { date: DAY, time: '23:59' },
  dir: 'life',
  ...extra,
});
const habit: Habit = {
  id: 'h',
  name: 'Stretching',
  color: '#22604f',
  rules: [
    {
      from: '2026-12-01',
      days: [1, 2, 3, 4, 5, 6, 7],
      target: 2,
      unit: null,
      source: 'manual',
    },
  ],
  remind: '20:00',
};
const all: NotificationSettings = {
  ...DEFAULT_NOTIFICATIONS,
  on: true,
  tasks: true,
};
const NO_ANSWER = { later: null, skipped: null };

// Ids of what is delivered at a moment, without the moment they are about
const due = (
  planner: Planner,
  moment: number,
  settings = all,
  delivered: string[] = [],
) =>
  dueAlerts(
    alertsOf(planner, settings, NO_ANSWER, moment),
    settings,
    (id) => delivered.includes(id),
    moment,
  );
const names = (...args: Parameters<typeof due>) =>
  due(...args).map(({ id }) => id.split(':').slice(0, 2).join(':'));

describe('what there is to remind of', () => {
  it('an event some minutes before, until it starts', () => {
    const planner = plan({ events: [event('talk', '18:00')] });
    expect(names(planner, at(DAY, '17:44'))).toEqual([]);
    expect(due(planner, at(DAY, '17:45'))).toMatchObject([
      { title: 'talk', text: '18:00–23:59, in 15 min' },
    ]);
    // The planner was closed at 17:45: it is still of use at 17:55.
    expect(names(planner, at(DAY, '17:55'))).toEqual(['event:talk']);
    expect(names(planner, at(DAY, '18:00'))).toEqual([]);
  });

  it('a reminder at its own minute, a block never', () => {
    const planner = plan({
      events: [
        event('call', '18:00', { kind: 'reminder', end: null }),
        event('rest', '18:00', { kind: 'block' }),
      ],
    });
    expect(names(planner, at(DAY, '17:59'))).toEqual([]);
    expect(names(planner, at(DAY, '18:00'))).toEqual(['event:call']);
  });

  it('a task follows its move, and one that is done is silent', () => {
    const planner = plan({ tasks: [task('own', { time: '18:00' })] });
    const moment = at(DAY, '17:50');
    const [before] = due(planner, moment);
    expect(before?.id).toContain('task:own');
    expect(names(toggleTask(planner, 'own'), moment)).toEqual([]);
    const moved = placeTask(planner, 'own', { date: DAY, time: '19:00' });
    expect(names(moved, moment)).toEqual([]);
    // It was reminded of at the old time already, and is again at the new one.
    expect(names(moved, at(DAY, '18:45'), all, [before?.id ?? ''])).toEqual([
      'task:own',
    ]);
  });

  it('a deadline with an hour and one without', () => {
    const planner = plan({
      tasks: [
        task('hour', { date: null, due: { date: DAY, time: '18:00' } }),
        task('day', { date: null, due: { date: DAY, time: null } }),
        task('missed', { date: null, due: { date: '2026-12-20', time: null } }),
      ],
    });
    expect(names(planner, at(DAY, '08:59'))).toEqual([]);
    expect(names(planner, at(DAY, '09:00'))).toEqual(['due:day']);
    expect(names(planner, at(DAY, '17:00'))).toEqual(['due:day', 'due:hour']);
    expect(names(planner, at(DAY, '18:00'))).toEqual(['due:day']);
  });

  it('a habit that is not done yet on its day', () => {
    const planner = plan({ habits: [habit] });
    expect(names(planner, at(DAY, '19:59'))).toEqual([]);
    expect(names(planner, at(DAY, '20:00'))).toEqual(['habit:h']);
    const part = setMark(planner, habit, DAY, 1);
    expect(names(part, at(DAY, '20:00'))).toEqual(['habit:h']);
    const done = setMark(planner, habit, DAY, 2);
    expect(names(done, at(DAY, '20:00'))).toEqual([]);
    const rules = habit.rules.map((rule) => ({ ...rule, days: [1] }));
    const other = plan({ habits: [{ ...habit, rules }] });
    expect(names(other, at(DAY, '20:00'))).toEqual([]);
  });

  it('a habit of any days, until the day or the week is done', () => {
    const [rule] = habit.rules;
    if (!rule) throw new Error('no rule');
    const weekly: Habit = {
      ...habit,
      rules: [{ ...rule, days: [], perWeek: 2, target: 1 }],
    };
    const planner = plan({ habits: [weekly] });
    const evening = (one: Planner) => names(one, at(DAY, '20:00'));
    expect(evening(planner)).toEqual(['habit:h']);
    expect(evening(setMark(planner, weekly, DAY, 1))).toEqual([]);
    const one = setMark(planner, weekly, '2026-12-21', 1);
    expect(evening(one)).toEqual(['habit:h']);
    expect(evening(setMark(one, weekly, '2026-12-22', 1))).toEqual([]);
    for (const kind of ['pause', 'archive'] as const)
      expect(
        evening(
          plan({
            habits: [{ ...weekly, breaks: [{ kind, from: DAY, to: DAY }] }],
          }),
        ),
      ).toEqual([]);
  });

  it('a week to look back at, from Sunday evening to Monday', () => {
    const planner = plan({ tasks: [task('own')] });
    expect(names(planner, at('2026-12-27', '17:59'))).toEqual([]);
    expect(names(planner, at('2026-12-27', '18:00'))).toEqual([
      'review:2026-12-21',
    ]);
    expect(names(planner, at('2026-12-28', '12:00'))).toEqual([
      'review:2026-12-21',
    ]);
    expect(names(planner, at('2026-12-29', '12:00'))).toEqual([]);
  });

  it('nothing if it is off, not chosen, or made up', () => {
    const planner = plan({ events: [event('talk', '18:00')] });
    const moment = at(DAY, '17:50');
    expect(names(planner, moment, { ...all, on: false })).toEqual([]);
    expect(names(planner, moment, { ...all, events: false })).toEqual([]);
    expect(names({ ...planner, example: true }, moment)).toEqual([]);
  });
});

describe('delivery', () => {
  it('happens once', () => {
    const planner = plan({ events: [event('talk', '18:00')] });
    const moment = at(DAY, '17:50');
    const ids = due(planner, moment).map(({ id }) => id);
    expect(names(planner, moment + 30_000, all, ids)).toEqual([]);
  });

  it('waits for the end of quiet hours or is skipped', () => {
    const planner = plan({
      events: [
        event('note', '23:30', { kind: 'reminder', end: null }),
        event('early', '08:00', { date: NEXT }),
        event('next', '08:10', { date: NEXT }),
      ],
      habits: [{ ...habit, remind: '23:15' }],
    });
    for (const [day, time] of [
      [DAY, '23:30'],
      [NEXT, '07:55'],
    ] as const)
      expect(names(planner, at(day, time))).toEqual([]);
    // One event has begun by then, and the day of the habit is over.
    expect(names(planner, at(NEXT, '08:00'))).toEqual([
      'event:note',
      'event:next',
    ]);
    expect(
      names(planner, at(NEXT, '08:00'), { ...all, quietMode: 'skip' }),
    ).toEqual([]);
    expect(names(planner, at(DAY, '23:30'), { ...all, quiet: false })).toEqual([
      'habit:h',
      'event:note',
    ]);
  });
});

it('hides the words, and leads to the entry', () => {
  const planner = plan({
    events: [event('talk', '18:00', { title: 'Doctor' })],
  });
  const [alert] = due(planner, at(DAY, '17:50')) as [Alert];
  expect(wordsOf(alert, all).title).toBe('Doctor');
  expect(
    JSON.stringify(wordsOf(alert, { ...all, hideText: true })),
  ).not.toMatch(/Doctor|18:00/);
  const address = new URL(addressOf(alert), 'http://localhost');
  expect(readOpened(address.searchParams.get('open'))).toEqual({
    kind: 'event',
    id: 'talk',
  });
  expect(readOpened('task:r@2026-12-24')?.id).toBe('r@2026-12-24');
  expect(readOpened('page:x')).toBeNull();
  expect(readOpened(null)).toBeNull();
});
