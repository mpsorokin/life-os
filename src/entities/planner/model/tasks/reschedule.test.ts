import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_FORMATS,
  formatsStore,
  momentAt,
  toMinutes,
} from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import type { CalendarEvent, Planner, Repeat, Task } from '../types.ts';
import { findTask } from './repeats.ts';
import {
  comesTwice,
  isLatePlace,
  isPlaceFree,
  moveOptions,
  moveSeries,
  placeOn,
  previewSeries,
  suggestPlaces,
  type MoveId,
  type Search,
} from './reschedule.ts';
import { placeTask } from './schedule.ts';

const THU = '2026-12-24';
const FRI = '2026-12-25';
const SAT = '2026-12-26';
const SUN = '2026-12-27';
const MON = '2026-12-28';
const empty: Planner = {
  ...cleanStart(examplePlanner(THU), THU),
  habits: [],
  trees: [],
};
const task = (extra: Partial<Task> = {}): Task => ({
  id: 'own',
  title: 'own',
  date: THU,
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const event = (
  id: string,
  from: string,
  to: string,
  date = THU,
): CalendarEvent => ({
  id,
  kind: 'event',
  title: id,
  date,
  time: from,
  end: { date, time: to },
  dir: 'life',
});
const plan = (parts: Partial<Planner>): Planner => ({ ...empty, ...parts });
const search = (clock: string, extra: Partial<Search> = {}): Search => ({
  minutes: 45,
  now: momentAt(THU, toMinutes(clock)),
  buffer: 0,
  step: 15,
  shortest: 15,
  allowedOn: () => [{ start: 8 * 60, end: 22 * 60 }],
  ...extra,
});
// Every option as “day time”, null: no room
const menu = (planner: Planner, own: Task, how: Search) =>
  Object.fromEntries(
    moveOptions(planner, own, how).map(({ id, place }) => [
      id,
      place && `${place.date ?? place.week ?? ''} ${place.time ?? ''}`.trim(),
    ]),
  ) as Partial<Record<MoveId, string | null>>;
const shown = (planner: Planner, own: Task, how: Search, days = 7) =>
  suggestPlaces(planner, own, how, days).list.map(
    ({ place }) => `${place.date} ${place.time}`,
  );

afterEach(() => void formatsStore.set(DEFAULT_FORMATS));

describe('the menu of moves', () => {
  const own = task();

  it('does not squeeze 45 minutes in before a meeting', () => {
    const planner = plan({
      tasks: [own],
      events: [event('meeting', '18:00', '19:00')],
    });
    expect(menu(planner, own, search('17:20')).later).toBe(`${THU} 19:00`);
    expect(shown(planner, own, search('17:20'))[0]).toBe(`${THU} 19:00`);
    // Exactly 45 minutes are enough.
    expect(menu(planner, own, search('17:10')).later).toBe(`${THU} 17:15`);
    // A pause around plans is kept too.
    expect(menu(planner, own, search('17:10', { buffer: 10 })).later).toBe(
      `${THU} 19:15`,
    );
  });

  it('names the exact time of each move', () => {
    const planner = plan({
      tasks: [own],
      events: [event('school', '08:00', '09:30', FRI)],
    });
    expect(menu(planner, own, search('14:10'))).toEqual({
      later: `${THU} 14:15`,
      morning: `${FRI} 09:30`,
      evening: `${FRI} 18:00`,
      saturday: `${SAT} 08:00`,
      sunday: `${SUN} 08:00`,
      week: MON,
      someday: '',
    });
  });

  it('says when there is no room or no time for plans', () => {
    const how = search('21:30', {
      allowedOn: (day) => (day === SAT ? [] : [{ start: 480, end: 1320 }]),
    });
    const options = moveOptions(plan({ tasks: [own] }), own, how);
    expect(options.find(({ id }) => id === 'later')).toMatchObject({
      place: null,
      isOff: false,
    });
    expect(options.find(({ id }) => id === 'saturday')).toMatchObject({
      place: null,
      isOff: true,
    });
  });

  it('frees the place of the task and offers another one', () => {
    const evening = task({ time: '19:00', minutes: 60 });
    const planner = plan({ tasks: [evening] });
    const how = search('14:10', { minutes: 60 });
    // Later is later than now stands, the next window is just the next one.
    expect(menu(planner, evening, how).later).toBe(`${THU} 20:00`);
    expect(shown(planner, evening, how)[0]).toBe(`${THU} 14:15`);
    const first = task({ date: FRI, time: '08:00', minutes: 60 });
    expect(menu(plan({ tasks: [first] }), first, how).morning).toBe(
      `${FRI} 09:00`,
    );
    // Its own old place is not in the way of a longer version of it.
    const half = task({ time: '19:30', minutes: 60 });
    expect(
      placeOn(plan({ tasks: [half] }), half, THU, {
        ...search('18:50'),
        minutes: 180,
      }),
    ).toEqual({ date: THU, time: '19:00', minutes: 180 });
  });

  it('goes on into the night after a day', () => {
    formatsStore.set({ ...DEFAULT_FORMATS, dayEnds: 180 });
    const how = search('23:50', {
      allowedOn: () => [{ start: 12 * 60, end: 26 * 60 }],
    });
    const [later] = moveOptions(plan({ tasks: [own] }), own, how);
    expect(later?.place).toEqual({
      date: THU,
      time: '00:00',
      night: true,
      minutes: 45,
    });
  });
});

describe('the next windows', () => {
  it('shows up to three and says why', () => {
    const own = task({ due: { date: SAT, time: null } });
    const { list } = suggestPlaces(
      plan({ tasks: [own] }),
      own,
      search('14:10'),
      7,
    );
    expect(list.map(({ place, why }) => [place.date, place.time, why])).toEqual(
      [
        [THU, '14:15', 'the soonest, 2 days before the deadline'],
        [FRI, '08:00', '1 day before the deadline'],
        [SAT, '08:00', 'on the day of the deadline'],
      ],
    );
  });

  it('puts the wanted part of the day first', () => {
    const own = task();
    const { list } = suggestPlaces(
      plan({ tasks: [own] }),
      own,
      search('14:10'),
      2,
      'evening',
    );
    expect(list.map(({ place, why }) => [place.date, place.time, why])).toEqual(
      [
        [THU, '18:00', ''],
        [FRI, '18:00', ''],
        [THU, '14:15', 'the soonest, not in the evening'],
      ],
    );
  });

  it('does not cross a deadline, and says that nothing is left before it', () => {
    const own = task({ due: { date: THU, time: '18:00' } });
    const planner = plan({
      tasks: [own],
      events: [event('meeting', '14:00', '17:30')],
    });
    expect(suggestPlaces(planner, own, search('14:10'), 7)).toEqual({
      list: [],
      isDueTight: true,
      isAllAbove: false,
    });
    // A shorter one fits, and the deadline has not moved.
    expect(
      suggestPlaces(planner, own, search('14:10', { minutes: 30 }), 7).list,
    ).toHaveLength(1);
    expect(findTask(planner, 'own')?.due).toEqual({ date: THU, time: '18:00' });
  });

  it('is not limited by a deadline that has passed', () => {
    const own = task({ due: { date: '2026-12-20', time: null } });
    const planner = plan({ tasks: [own] });
    expect(shown(planner, own, search('14:10'))).toHaveLength(3);
  });

  it('leaves out what is offered already, and says if that is all', () => {
    const own = task();
    const planner = plan({ tasks: [own] });
    const how = search('14:10');
    const [first, ...rest] = suggestPlaces(planner, own, how, 7).list;
    const offered = first ? [first.place] : [];
    const next = suggestPlaces(planner, own, how, 7, undefined, offered);
    expect(next.list).toHaveLength(3);
    expect(next.list.slice(0, 2)).toEqual(rest);
    const today = suggestPlaces(planner, own, how, 1, undefined, offered);
    expect(today).toEqual({ list: [], isDueTight: false, isAllAbove: true });
  });

  it('looks further when asked', () => {
    const own = task();
    const how = search('14:10', {
      allowedOn: (day) =>
        day === '2027-01-05' ? [{ start: 480, end: 1320 }] : [],
    });
    const planner = plan({ tasks: [own] });
    expect(suggestPlaces(planner, own, how, 7)).toEqual({
      list: [],
      isDueTight: false,
      isAllAbove: false,
    });
    expect(shown(planner, own, how, 28)).toEqual(['2027-01-05 08:00']);
  });
});

it('notices that a window was taken or has passed', () => {
  const own = task();
  const place = { date: THU, time: '14:15', minutes: 45 };
  const planner = plan({ tasks: [own] });
  expect(isPlaceFree(planner, own, place, search('14:10'))).toBe(true);
  expect(isPlaceFree(planner, own, place, search('14:20'))).toBe(false);
  const taken = { ...planner, events: [event('new', '14:30', '15:00')] };
  expect(isPlaceFree(taken, own, place, search('14:10'))).toBe(false);
  const loose = { date: THU, time: null };
  expect(isPlaceFree(taken, own, loose, search('14:10'))).toBe(true);
});

it('knows which places are after the deadline', () => {
  const own = task({ due: { date: FRI, time: '12:00' } });
  const at = (date: string, time: string | null) =>
    isLatePlace(own, { date, time }, 45);
  expect(at(FRI, '11:15')).toBe(false);
  expect(at(FRI, '11:30')).toBe(true);
  expect(at(FRI, null)).toBe(false);
  expect(at(SAT, null)).toBe(true);
  expect(isLatePlace(own, { date: null, week: MON, time: null }, 45)).toBe(
    true,
  );
  expect(isLatePlace(own, { date: null, time: null }, 45)).toBe(false);
});

describe('a series', () => {
  const series = (extra: Partial<Repeat> = {}): Repeat => ({
    id: 'r',
    rule: { unit: 'week', every: 1, days: [4, 6] },
    start: THU,
    until: null,
    skip: [],
    weekly: false,
    task: { title: 'Run', time: '10:00', minutes: 45, dir: 'gym' },
    ...extra,
  });
  const one = `r@${THU}`;

  it('moves one occurrence and keeps its id and the rule', () => {
    const planner = plan({ repeats: [series()] });
    const own = findTask(planner, one);
    if (!own) throw new Error('No occurrence');
    const later = moveOptions(planner, own, search('09:00'))[0]?.place;
    // 10:00 is its own place, so later is after it.
    expect(later).toMatchObject({ date: THU, time: '10:45' });
    const after = placeTask(planner, one, { date: FRI, time: '09:00' });
    expect(findTask(after, one)).toMatchObject({ id: one, date: FRI });
    expect(after.repeats).toEqual(planner.repeats);
    expect(comesTwice(planner, own, { date: SAT, time: null })).toBe(true);
    expect(comesTwice(planner, own, { date: FRI, time: null })).toBe(false);
  });

  it('shows the days that a move of the series touches', () => {
    const planner = plan({
      repeats: [series({ due: { after: 2, time: null } })],
      tasks: [
        task({ id: `r@${SAT}`, date: SUN, title: 'Run' }),
        task({ id: 'r@2026-12-31', done: true }),
      ],
    });
    const place = { date: FRI, time: '09:00', minutes: 45 };
    expect(previewSeries(planner, one, place)).toEqual({
      was: [THU, SAT, '2026-12-31', '2027-01-02', '2027-01-07'],
      will: [FRI, SAT, '2027-01-01', '2027-01-02', '2027-01-08'],
      dropped: 1,
    });
    const after = moveSeries(planner, one, place, 'new');
    expect(after.repeats).toMatchObject([
      {
        id: 'new',
        rule: { days: [5, 6] },
        start: FRI,
        due: { after: 2 },
        task: { time: '09:00' },
      },
    ]);
    // What is done stays as history.
    expect(after.tasks.map(({ id }) => id)).toEqual(['r@2026-12-31']);
  });

  it('is never moved before the day it is cut at, or to nowhere', () => {
    const planner = plan({ repeats: [series()] });
    const later = `r@${SAT}`;
    expect(moveSeries(planner, later, { date: FRI, time: null }, 'x')).toBe(
      planner,
    );
    expect(
      moveSeries(
        planner,
        later,
        { date: null, time: null, someday: true },
        'x',
      ),
    ).toBe(planner);
  });
});
