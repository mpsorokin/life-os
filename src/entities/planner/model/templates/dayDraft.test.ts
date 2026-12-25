import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FORMATS,
  formatsStore,
  momentAt,
  toMinutes,
} from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { saveTask, tasksOn, toggleTask } from '../planner.ts';
import { eventsOn } from '../tasks/events.ts';
import { repeatTask } from '../tasks/repeats.ts';
import { placeTask, spanLabel } from '../tasks/schedule.ts';
import type {
  CalendarEvent,
  DayTemplate,
  Planner,
  Task,
  TemplateItem,
} from '../types.ts';
import {
  applyDay,
  draftDay,
  editsOf,
  type DayDraft,
  type DayPlan,
  type ItemEdit,
} from './dayDraft.ts';
import { STARTER_TEMPLATES } from './starters.ts';

const DAY = '2026-12-24';
const NEXT = '2026-12-25';
const empty: Planner = {
  ...cleanStart(examplePlanner(DAY), DAY),
  habits: [],
  trees: [],
};
const call: CalendarEvent = {
  id: 'call',
  kind: 'event',
  title: 'Client call',
  date: DAY,
  time: '18:00',
  end: { date: DAY, time: '18:30' },
  dir: 'front',
};
const withCall: Planner = { ...empty, events: [call] };
const workday = STARTER_TEMPLATES[0];
if (!workday) throw new Error('The starters have changed');

const RULES = { buffer: 0, step: 15, shortest: 15 };
const MORNING = momentAt(DAY, 0);

const item = (
  id: string,
  minutes: number,
  when: TemplateItem['when'],
  extra: Partial<TemplateItem> = {},
): TemplateItem => ({
  ...{ id, title: id, kind: 'task', minutes, dir: 'life', when },
  ...extra,
});
const at = (time: string) => ({ kind: 'clock' as const, time });
const after = (minutes: number) => ({ kind: 'start' as const, after: minutes });
const next = (minutes = 0) => ({ kind: 'previous' as const, after: minutes });
const free = { kind: 'free' as const };
const template = (...items: TemplateItem[]): DayTemplate => ({
  ...{ id: 'tpl', kind: 'day', name: 'Test', items },
});
const plan = (
  start = '11:30',
  until = '23:00',
  edits: Record<string, ItemEdit> = {},
  day = DAY,
): DayPlan => ({
  day,
  start: toMinutes(start),
  until: toMinutes(until) || 1440,
  edits,
});
const draft = (
  planner: Planner,
  day: DayTemplate,
  ask = plan(),
  rules = RULES,
  now = MORNING,
) => draftDay(planner, day, ask, rules, now);

let count = 0;
const made = { newId: () => `made-${++count}`, created: DAY };
const apply = (planner: Planner, day: DayTemplate, ask = plan()) =>
  applyDay(planner, day, ask, RULES, MORNING, made);

// “Work 12:30–15:30”, as the day would read
const lines = ({ rows }: DayDraft) =>
  rows
    .flatMap(({ item: { title }, parts }) =>
      parts.map((part) => ({ title, ...part })),
    )
    .sort((a, b) => a.start - b.start)
    .map(
      ({ title, start, minutes }) =>
        `${title} ${spanLabel({ start, end: start + minutes })}`,
    );
const row = (result: DayDraft, id: string) => {
  const found = result.rows.find((one) => one.item.id === id);
  if (!found) throw new Error(`No ${id}`);
  return found;
};
const titled = (planner: Planner, title: string): Task => {
  const found = planner.tasks.find((task) => task.title === title);
  if (!found) throw new Error(`No ${title}`);
  return found;
};

afterEach(() => formatsStore.set(DEFAULT_FORMATS));

describe('the example from ideas/10-templates.md', () => {
  it('goes around the call that is planned already', () => {
    const result = draft(withCall, workday);
    expect(lines(result)).toEqual([
      'Breakfast 12:00–12:30',
      'Work 12:30–15:30',
      'Lunch 15:30–16:30',
      'Work after lunch 16:30–18:00',
      'Work after lunch 18:30–21:30',
      'Personal project 21:30–22:30',
    ]);
    expect(result).toMatchObject({ added: 6, changed: 0, missing: 0 });
    // Work together with the call is 8 hours.
    const work = result.rows
      .filter(({ item: { title } }) => title.startsWith('Work'))
      .reduce((sum, { minutes }) => sum + minutes, 0);
    expect(work + 30).toBe(480);

    const applied = apply(withCall, workday);
    expect(eventsOn(applied, DAY)).toEqual([call]);
    expect(tasksOn(applied, DAY)).toHaveLength(6);
  });

  it('makes up no call on a day without one', () => {
    const applied = apply(empty, workday);
    expect(eventsOn(applied, DAY)).toEqual([]);
    expect(lines(draft(empty, workday))).toContain(
      'Work after lunch 16:30–21:00',
    );
  });

  it('says what does not fit when the day starts at 15:00', () => {
    const result = draft(withCall, workday, plan('15:00', '23:00'));
    // 8 hours are left, 30 minutes of them are the call.
    expect(result.missing).toBeGreaterThan(0);
    expect(row(result, 'starter-workday-4').missing).toBe(60);
    const placed = result.rows.flatMap(({ parts }) => parts);
    for (const { start, minutes } of placed) {
      expect(start + minutes).toBeLessThanOrEqual(23 * 60);
      expect(start + minutes <= 18 * 60 || start >= 18.5 * 60).toBe(true);
    }
    const all = result.rows.reduce((sum, { minutes }) => sum + minutes, 0);
    const taken = placed.reduce((sum, { minutes }) => sum + minutes, 0);
    expect(all - taken).toBe(result.missing);
  });

  it('counts the pause from the settings', () => {
    const result = draft(withCall, workday, plan(), { ...RULES, buffer: 10 });
    const spans = [
      ...result.rows.flatMap(({ parts }) =>
        parts.map(({ start, minutes }) => ({ start, end: start + minutes })),
      ),
      { start: 18 * 60, end: 18.5 * 60 },
    ].sort((a, b) => a.start - b.start);
    for (const [i, { end }] of spans.entries()) {
      const following = spans[i + 1];
      if (following) expect(following.start - end).toBeGreaterThanOrEqual(10);
    }
    expect(result.missing).toBeGreaterThan(0);
  });
});

describe('places', () => {
  it('names what is in the way and where it was meant to be', () => {
    const result = draft(withCall, template(item('Read', 60, at('17:30'))));
    expect(lines(result)).toEqual(['Read 18:30–19:30']);
    expect(row(result, 'Read')).toMatchObject({
      wanted: 17.5 * 60,
      because: 'Client call',
    });
  });

  it('splits only what may be split', () => {
    const long = item('Long', 120, at('17:00'));
    expect(lines(draft(withCall, template(long)))).toEqual([
      'Long 18:30–20:30',
    ]);
    expect(lines(draft(withCall, template({ ...long, split: true })))).toEqual([
      'Long 17:00–18:00',
      'Long 18:30–19:30',
    ]);
  });

  it('puts a fixed hour before what only follows', () => {
    const result = draft(
      empty,
      template(
        item('Work', 240, after(0), { split: true }),
        item('More', 180, next(), { split: true }),
        item('Lesson', 60, at('17:00')),
      ),
    );
    expect(lines(result)).toEqual([
      'Work 11:30–15:30',
      'More 15:30–17:00',
      'Lesson 17:00–18:00',
      'More 18:00–19:30',
    ]);
  });

  it('keeps to the allowed hours and the pause of an item', () => {
    const result = draft(
      empty,
      template(
        item('Walk', 30, free, { from: '14:00', to: '16:00' }),
        item('Nap', 30, next(), { pause: 20 }),
      ),
    );
    expect(lines(result)).toEqual(['Walk 14:00–14:30', 'Nap 14:50–15:20']);
    const late = draft(
      empty,
      template(item('Walk', 30, free, { to: '12:00' })),
      plan('11:45'),
    );
    expect(row(late, 'Walk').missing).toBe(30);
  });

  it('gives the room of an optional item to one that has to be done', () => {
    const items = [
      item('Must', 60, free),
      item('Maybe', 60, at('12:00'), { optional: true }),
    ];
    const tight = plan('11:30', '13:00');
    const result = draft(empty, template(...items), tight);
    expect(lines(result)).toEqual(['Must 11:30–12:30']);
    expect(row(result, 'Maybe').missing).toBe(60);
    // With enough room both stay.
    expect(lines(draft(empty, template(...items)))).toHaveLength(2);
  });

  it('puts nothing without an hour into the past', () => {
    const now = momentAt(DAY, 14 * 60 + 5);
    const result = draft(
      empty,
      template(item('Any', 30, free)),
      plan('09:00'),
      RULES,
      now,
    );
    expect(lines(result)).toEqual(['Any 14:15–14:45']);
  });

  it('goes on after midnight with the real date of an event', () => {
    const night = {
      ...plan('20:00'),
      until: 26 * 60,
    };
    const day = template(
      item('Late', 60, at('00:30')),
      item('Party', 60, at('23:30'), { kind: 'event' }),
    );
    const applied = apply(empty, day, night);
    expect(titled(applied, 'Late')).toMatchObject({
      date: DAY,
      time: '00:30',
      night: true,
    });
    expect(applied.events[0]).toMatchObject({
      date: DAY,
      time: '23:30',
      end: { date: NEXT, time: '00:30' },
    });
  });

  it('leaves the choices of the user where they are', () => {
    const items = template(item('A', 60, at('12:00')), item('B', 30, next()));
    const byHand = plan('11:30', '23:00', {
      A: { parts: [{ start: 15 * 60, minutes: 45 }], minutes: 45 },
    });
    expect(lines(draft(empty, items, byHand))).toEqual([
      'A 15:00–15:45',
      'B 15:45–16:15',
    ]);
    const without = plan('11:30', '23:00', { A: { off: true } });
    expect(lines(draft(empty, items, without))).toEqual(['B 11:30–12:00']);
  });
});

describe('what does not fit', () => {
  const day = template(item('Long', 180, after(0)));
  const short = (edit?: ItemEdit) =>
    plan('20:00', '22:00', edit ? { Long: edit } : {});

  it('stays out of the plan unless it is sent somewhere', () => {
    expect(draft(empty, day, short())).toMatchObject({
      missing: 180,
      added: 0,
    });
    expect(tasksOn(apply(empty, day, short()), DAY)).toEqual([]);
    const later = apply(empty, day, short({ rest: 'week' }));
    expect(titled(later, 'Long')).toMatchObject({
      ...{ date: null, week: '2026-12-21', time: null, minutes: 180 },
    });
    const list = apply(empty, day, short({ rest: 'list' }));
    expect(titled(list, 'Long')).toMatchObject({ date: DAY, time: null });
  });

  it('fits once it is made shorter', () => {
    const result = draft(empty, day, short({ minutes: 120 }));
    expect(lines(result)).toEqual(['Long 20:00–22:00']);
    expect(result.missing).toBe(0);
  });
});

describe('the second time', () => {
  const again = (planner: Planner, ask = plan()) =>
    draft(planner, workday, ask);

  it('changes nothing and makes no second copy', () => {
    const once = apply(withCall, workday);
    expect(again(once)).toMatchObject({ added: 0, changed: 0, gone: [] });
    const twice = apply(once, workday);
    expect(twice.tasks).toEqual(once.tasks);
    expect(twice.events).toEqual(once.events);
  });

  it('moves only what was not touched', () => {
    let planner = apply(withCall, workday);
    planner = toggleTask(planner, titled(planner, 'Breakfast').id);
    const lunch = titled(planner, 'Lunch');
    planner = placeTask(planner, lunch.id, { date: DAY, time: '16:00' });
    const renamed = { ...titled(planner, 'Work'), title: 'Deep work' };
    planner = saveTask(planner, renamed);

    const later = apply(planner, workday, plan('12:30'));
    expect(titled(later, 'Breakfast')).toEqual(titled(planner, 'Breakfast'));
    expect(titled(later, 'Lunch')).toEqual(titled(planner, 'Lunch'));
    expect(titled(later, 'Deep work')).toMatchObject({
      id: renamed.id,
      minutes: 150, // up to the lunch that was moved by hand
      time: '13:30',
    });
    expect(later.tasks.length).toBeGreaterThanOrEqual(planner.tasks.length);
  });

  it('puts the parts together when the call is gone', () => {
    const once = apply(withCall, workday);
    const without = { ...once, events: [] };
    const result = again(without);
    expect(result.gone).toHaveLength(1);
    const twice = apply(without, workday);
    const work = twice.tasks.filter((t) => t.title === 'Work after lunch');
    expect(work).toMatchObject([{ time: '16:30', minutes: 270 }]);
  });

  it('keeps what was placed by hand in the preview', () => {
    const byHand = plan('11:30', '23:00', {
      'starter-workday-2': {
        parts: [{ start: 960, minutes: 30 }],
        minutes: 30,
      },
    });
    const once = apply(withCall, workday, byHand);
    const twice = apply(once, workday, plan('12:00'));
    expect(titled(twice, 'Lunch')).toMatchObject({
      time: '16:00',
      minutes: 30,
    });
  });

  it('does not bring back the rest that went to the week', () => {
    const day = template(item('Long', 180, after(0), { split: true }));
    const ask = plan('20:00', '22:00', { Long: { rest: 'week' } });
    const once = apply(empty, day, ask);
    expect(once.tasks).toHaveLength(2);
    const result = draft(once, day, plan('20:00', '22:00'));
    expect(result).toMatchObject({ added: 0, changed: 0, missing: 0 });
  });

  it('takes away the hour, not the task, when there is no room any more', () => {
    const day = template(item('Read', 60, after(0)));
    const once = apply(empty, day, plan('20:00'));
    const full = {
      ...once,
      events: [{ ...call, time: '20:00', end: { date: DAY, time: '23:00' } }],
    };
    const twice = apply(full, day, plan('20:00'));
    expect(titled(twice, 'Read')).toMatchObject({ date: DAY, time: null });
    // And gives it back when the room is there again.
    const back = apply({ ...twice, events: [] }, day, plan('20:00'));
    expect(titled(back, 'Read')).toMatchObject({ time: '20:00' });
    expect(back.tasks).toHaveLength(1);
  });

  it('remembers what was left out', () => {
    const id = 'starter-workday-4';
    const once = apply(
      empty,
      workday,
      plan('11:30', '23:00', { [id]: { off: true } }),
    );
    expect(once.dayStarts[DAY]).toEqual({
      template: workday.id,
      start: 690,
      until: 1380,
      off: [id],
    });
    expect(editsOf(once, DAY, workday.id)).toEqual({ [id]: { off: true } });
    expect(editsOf(once, DAY, 'other')).toEqual({});
  });
});

describe('what is there already', () => {
  it('is not written down twice', () => {
    const day = template(
      item('client call', 30, at('18:00'), { kind: 'event' }),
      item('Notes', 30, next()),
    );
    const result = draft(withCall, day);
    expect(row(result, 'client call').state).toBe('there');
    expect(lines(result)).toEqual(['Notes 18:30–19:00']);
    // At another hour it is another call.
    const other = template(item('Client call', 30, at('12:00')));
    expect(draft(withCall, other).added).toBe(1);
  });

  it('comes from its series, or not at all', () => {
    const planner = repeatTask(
      empty,
      { ...item('Stand-up', 30, free), date: DAY, time: '12:00', done: false },
      { unit: 'week', every: 1 },
      null,
      'series',
    );
    const day = template(
      item('Stand-up', 30, at('12:00'), { repeat: 'series' }),
      item('Notes', 30, next()),
    );
    const result = draft(planner, day);
    expect(row(result, 'Stand-up').state).toBe('series');
    expect(lines(result)).toEqual(['Notes 12:30–13:00']);
    const friday = draft(planner, day, plan('11:30', '23:00', {}, NEXT));
    expect(row(friday, 'Stand-up').state).toBe('absent');
    expect(lines(friday)).toEqual(['Notes 11:30–12:00']);
  });

  it('frees the hour of a task that was done early', () => {
    const early: Planner = {
      ...empty,
      tasks: [
        {
          ...{ id: 'x', title: 'Early', date: DAY, time: '15:00' },
          ...{ dir: 'life' as const, done: true },
        },
      ],
    };
    const day = template(item('Read', 60, at('15:00')));
    const noon = momentAt(DAY, 12 * 60);
    expect(lines(draft(early, day, plan(), RULES, noon))).toEqual([
      'Read 15:00–16:00',
    ]);
    // Later in the evening the hour is known to have been spent.
    const evening = momentAt(DAY, 20 * 60);
    expect(lines(draft(early, day, plan(), RULES, evening))).toEqual([
      'Read 16:00–17:00',
    ]);
  });

  it('goes around the timer that runs', () => {
    const planner: Planner = {
      ...empty,
      time: [
        {
          ...{ id: 't', project: null, note: '', date: DAY },
          start: momentAt(DAY, 11 * 60),
          end: null,
        },
      ],
    };
    const now = momentAt(DAY, 12 * 60);
    expect(
      lines(
        draft(
          planner,
          template(item('Read', 60, after(0))),
          plan(),
          RULES,
          now,
        ),
      ),
    ).toEqual(['Read 12:00–13:00']);
  });
});
