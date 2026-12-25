import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FORMATS,
  formatsStore,
  momentAt,
  toMinutes,
} from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { tasksOn } from '../planner.ts';
import type { CalendarEvent, Planner, Task } from '../types.ts';
import { eventEntries, eventLabel, eventsOn } from './events.ts';
import {
  dayLoad,
  freeSlots,
  isStillFree,
  slotMinutes,
  slotsFor,
  slotSpan,
  waitingTasks,
} from './freeTime.ts';
import { placeTask, spanLabel } from './schedule.ts';

const DAY = '2026-12-24';
const NEXT = '2026-12-25';
const empty: Planner = {
  ...cleanStart(examplePlanner(DAY), DAY),
  habits: [],
  trees: [],
};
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
  from: string,
  to: string,
  extra: Partial<CalendarEvent> = {},
): CalendarEvent => ({
  id,
  kind: 'event',
  title: id,
  date: DAY,
  time: from,
  end: { date: extra.date ?? DAY, time: to },
  dir: 'life',
  ...extra,
});
const hours = (from: string, to: string) => ({
  start: toMinutes(from),
  end: toMinutes(to) || 1440,
});
const RULES = { buffer: 0, step: 15, shortest: 15 };
const MORNING = momentAt(DAY, 0);
const free = (
  planner: Planner,
  allowed = [hours('13:00', '18:00')],
  now = MORNING,
  rules = RULES,
  day = DAY,
) =>
  freeSlots(planner, day, allowed, now, rules).map((slot) =>
    spanLabel(slotSpan(day, slot)),
  );

afterEach(() => formatsStore.set(DEFAULT_FORMATS));

// The example from ideas/09-calendar.md
const busy: Planner = {
  ...empty,
  events: [
    event('a', '14:00', '15:00'),
    event('b', '14:30', '15:30'),
    event('c', '17:00', '17:30', { kind: 'block' }),
  ],
};

describe('free windows', () => {
  it('count what overlaps once, and offer one window for 75 minutes', () => {
    expect(free(busy)).toEqual(['13:00–14:00', '15:30–17:00', '17:30–18:00']);
    const slots = freeSlots(
      busy,
      DAY,
      [hours('13:00', '18:00')],
      MORNING,
      RULES,
    );
    expect(slots.reduce((sum, slot) => sum + slotMinutes(slot), 0)).toBe(180);
    expect(slotsFor(slots, 75).map((s) => spanLabel(slotSpan(DAY, s)))).toEqual(
      ['15:30–17:00'],
    );
    expect(dayLoad(busy, DAY, [hours('13:00', '18:00')])).toMatchObject({
      taken: 120,
      left: 180,
    });
  });

  it('take a task that is exactly as long', () => {
    const planner = {
      ...empty,
      events: [event('a', '13:00', '14:00'), event('b', '14:45', '18:00')],
    };
    const slots = freeSlots(
      planner,
      DAY,
      [hours('13:00', '18:00')],
      MORNING,
      RULES,
    );
    expect(slotsFor(slots, 45)).toHaveLength(1);
    expect(slotsFor(slots, 46)).toEqual([]);
  });

  it('keep a pause on both sides, but not at the ends of the day', () => {
    expect(free(busy, undefined, undefined, { ...RULES, buffer: 10 })).toEqual([
      '13:00–13:50',
      '15:45–16:50',
      '17:45–18:00',
    ]);
  });

  it('start after now, on the grid, and skip the short ones', () => {
    const now = momentAt(DAY, toMinutes('15:41'));
    expect(free(busy, undefined, now)).toEqual(['15:45–17:00', '17:30–18:00']);
    expect(
      free(busy, undefined, now + 1000, { ...RULES, shortest: 60 }),
    ).toEqual(['15:45–17:00']);
    expect(free(busy, undefined, momentAt(DAY, 1080))).toEqual([]);
  });

  it('are taken by open tasks and changed repeats, not by reminders', () => {
    const planner: Planner = {
      ...empty,
      tasks: [
        task('open', { time: '13:00', minutes: 30 }),
        task('done', { time: '14:00', done: true }),
        task('any'),
      ],
      events: [
        event('r', '', '', { kind: 'reminder', time: '16:00', end: null }),
      ],
      repeats: [
        {
          id: 'r',
          rule: { unit: 'day', every: 1 },
          start: DAY,
          until: null,
          skip: [],
          weekly: false,
          task: { title: 'Daily', time: '15:00', minutes: 60, dir: 'life' },
        },
      ],
    };
    expect(free(planner)).toEqual(['13:30–15:00', '16:00–18:00']);
    const moved = placeTask(planner, `r@${DAY}`, { date: DAY, time: '17:00' });
    expect(free(moved)).toEqual(['13:30–17:00']);
  });

  it('say when a place that was offered is taken', () => {
    const slots = freeSlots(
      busy,
      DAY,
      [hours('13:00', '18:00')],
      MORNING,
      RULES,
    );
    const at = (time: string) => momentAt(DAY, toMinutes(time));
    expect(isStillFree(slots, at('15:30'), 90)).toBe(true);
    expect(isStillFree(slots, at('15:30'), 91)).toBe(false);
    expect(isStillFree(slots, at('14:00'), 15)).toBe(false);
  });
});

describe('the load', () => {
  it('adds what waits for an hour: 9 of 8 hours', () => {
    const planner = {
      ...empty,
      tasks: [task('big', { minutes: 180 }), task('unknown')],
      events: [
        event('work', '10:00', '16:00'),
        event('late', '20:00', '21:00'),
        event('sleep', '23:00', '23:30', { kind: 'block' }),
      ],
    };
    expect(dayLoad(planner, DAY, [hours('10:00', '18:00')])).toEqual({
      allowed: 480,
      taken: 360,
      left: 120,
      toPlace: 180,
      unknown: 1,
      outside: 60,
      share: 1.125,
      over: 60,
    });
    expect(dayLoad(planner, DAY, []).share).toBeNull();
  });

  it('counts a block with tasks in it once', () => {
    const planner = {
      ...empty,
      tasks: [task('in', { time: '14:00', minutes: 30 })],
      events: [event('b', '14:00', '16:00', { kind: 'block' })],
    };
    expect(dayLoad(planner, DAY, [hours('13:00', '18:00')]).taken).toBe(120);
  });

  it('leaves the old place of a task that moves', () => {
    const planner = {
      ...empty,
      tasks: [task('t', { time: '14:00', minutes: 120 })],
    };
    const moved = placeTask(planner, 't', { date: NEXT, time: '15:00' });
    const taken = (p: Planner, day: string) =>
      dayLoad(p, day, [hours('13:00', '18:00')]).taken;
    expect([taken(planner, DAY), taken(planner, NEXT)]).toEqual([120, 0]);
    expect([taken(moved, DAY), taken(moved, NEXT)]).toEqual([0, 120]);
  });
});

describe('a day that goes on after midnight', () => {
  const night = {
    ...empty,
    tasks: [
      task('late', { time: '23:30', minutes: 60 }),
      task('tonight', { time: '01:00', night: true, minutes: 30 }),
    ],
    events: [event('call', '00:45', '01:00', { date: NEXT })],
  };

  it('has windows on both sides of it', () => {
    expect(free(night, [{ start: 22 * 60, end: 27 * 60 }])).toEqual([
      '22:00–23:30',
      '00:30–00:45',
      '01:30–03:00',
    ]);
    // A task that began on the day before still takes the time.
    expect(free(night, [{ start: 0, end: 120 }], MORNING, RULES, NEXT)).toEqual(
      ['00:30–00:45', '01:30–02:00'],
    );
  });

  it('counts each task on one day', () => {
    expect(tasksOn(night, DAY).map(({ id }) => id)).toEqual([
      'late',
      'tonight',
    ]);
    expect(tasksOn(night, NEXT)).toEqual([]);
  });

  it('shows a meeting of the night in the plan of the evening', () => {
    expect(eventsOn(night, DAY)).toEqual([]);
    expect(eventsOn(night, NEXT)).toHaveLength(1);
    formatsStore.set({ ...DEFAULT_FORMATS, dayEnds: 180 });
    const [call] = eventsOn(night, DAY);
    expect(call && eventLabel(call, DAY)).toBe('25 December · 00:45–01:00');
    expect(eventEntries(night, DAY)).toMatchObject([
      { start: 1485, end: 1500 },
    ]);
    expect(eventsOn(night, NEXT)).toEqual([]);
  });

  it('cuts a long event only to draw it', () => {
    const party = event('party', '22:00', '', {
      end: { date: NEXT, time: '02:00' },
    });
    const planner = { ...empty, events: [party] };
    expect(eventEntries(planner, DAY)).toMatchObject([
      { start: 1320, end: 1440, event: party },
    ]);
    expect(eventEntries(planner, NEXT)).toMatchObject([{ start: 0, end: 120 }]);
    expect(eventLabel(party, DAY)).toBe('22:00 – 25 December · 02:00');
  });
});

describe('when the clocks change', () => {
  const nightOf = (day: string) =>
    dayLoad(empty, day, [{ start: 0, end: 8 * 60 }]).allowed;

  it('a night is an hour shorter in spring and longer in autumn', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, zone: 'Europe/Bucharest' });
    expect(nightOf('2027-03-28')).toBe(7 * 60);
    expect(nightOf('2027-10-31')).toBe(9 * 60);
    expect(nightOf('2027-05-05')).toBe(8 * 60);
  });

  it('a window over the change has its real length', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, zone: 'Europe/Bucharest' });
    const spring = '2027-03-28';
    const [slot] = freeSlots(
      empty,
      spring,
      [{ start: 60, end: 300 }],
      momentAt(spring, 0),
      RULES,
    );
    expect(slot && slotMinutes(slot)).toBe(180);
    expect(slot && spanLabel(slotSpan(spring, slot))).toBe('01:00–05:00');
  });

  it('another zone moves the windows with the clock', () => {
    const now = Date.parse('2026-12-24T12:00:00Z');
    formatsStore.set({ ...DEFAULT_FORMATS, zone: 'Europe/Bucharest' });
    expect(free(busy, undefined, now)).toEqual(['15:30–17:00', '17:30–18:00']);
    formatsStore.set({ ...DEFAULT_FORMATS, zone: 'America/New_York' });
    expect(free(busy, undefined, now)).toHaveLength(3);
  });
});

it('offers the tasks of the day, then of the week, then the inbox', () => {
  const planner = {
    ...empty,
    tasks: [
      task('inbox', { date: null }),
      task('soon', { date: null, due: { date: NEXT, time: null } }),
      task('someday', { date: null, someday: true }),
      task('week', { date: null, week: '2026-12-21' }),
      task('day'),
      task('timed', { time: '10:00' }),
      task('done', { done: true }),
    ],
  };
  expect(waitingTasks(planner, DAY).map((w) => w.task.id)).toEqual([
    'day',
    'week',
    'soon',
    'inbox',
  ]);
});
