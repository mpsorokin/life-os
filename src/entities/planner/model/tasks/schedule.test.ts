import { describe, expect, it } from 'vitest';
import { toTime } from '@/shared/lib/index.ts';
import { examplePlanner } from '../data/example.ts';
import { tasksOn } from '../planner.ts';
import {
  apartFrom,
  filledIn,
  hourScale,
  laneOut,
  lengthLabel,
  nudge,
  overlapsOf,
  placeTask,
  snapLength,
  snapStart,
  spanOf,
  spanOn,
  taskEntries,
  type Entry,
} from './schedule.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);
const find = (id: string, p = planner) => {
  const task = p.tasks.find((t) => t.id === id);
  if (!task) throw new Error(`no task ${id}`);
  return task;
};

describe('time', () => {
  it('snaps to a quarter of an hour and stays inside the day', () => {
    expect(snapStart(607, 60)).toBe(600);
    expect(snapStart(608, 60)).toBe(615);
    expect(snapStart(-30, 60)).toBe(0);
    expect(toTime(snapStart(2000, 60))).toBe('23:00');
    expect(snapLength(-50, 600)).toBe(15);
    expect(snapLength(900, 23 * 60)).toBe(60);
  });

  it('follows the step from the settings', () => {
    expect(snapStart(607, 60, 0, 1440, 5)).toBe(605);
    expect(snapStart(607, 60, 0, 1440, 30)).toBe(600);
    expect(snapStart(2000, 5, 0, 1440, 30)).toBe(1410);
    expect(snapLength(2, 600, 5)).toBe(5);
  });

  it('shows the chosen hours, and more if a task needs it', () => {
    const shown = { start: 9 * 60, end: 20 * 60 };
    const range = (spans: { start: number; end: number }[]) => {
      const { from, to } = hourScale(spans, shown);
      return [from / 60, to / 60];
    };
    expect(range([])).toEqual([9, 20]);
    expect(range([{ start: 450, end: 1230 }])).toEqual([7, 21]);
  });

  it('takes an hour unless a length is set, and goes on after midnight', () => {
    expect(spanOf(find('c'))).toEqual({ start: 960, end: 1020 });
    expect(spanOf(find('b'))).toEqual({ start: 750, end: 840 });
    expect(spanOf(find('e'))).toBeNull();
    expect(spanOf({ ...find('c'), time: '23:30' })?.end).toBe(1470);
    const night = spanOf({ ...find('c'), time: '00:30', night: true });
    expect(night).toEqual({ start: 1470, end: 1530 });
    expect(night && spanOn(TODAY, night)).toBe('25 December · 00:30–01:30');
  });

  it('writes lengths', () => {
    expect([15, 60, 75].map(lengthLabel)).toEqual([
      '15 min',
      '1 h',
      '1 h 15 min',
    ]);
  });
});

describe('placeTask', () => {
  it('moves to a day and time and keeps the rest', () => {
    const next = placeTask(planner, 'd', { date: '2026-12-26', time: '10:15' });
    expect(find('d', next)).toEqual({
      ...find('d'),
      date: '2026-12-26',
      time: '10:15',
    });
  });

  it('without a date drops the time and the main mark', () => {
    const next = placeTask(planner, 'b', { date: null, time: '10:00' });
    expect(find('b', next)).toMatchObject({
      date: null,
      time: null,
      main: false,
      minutes: 90,
    });
  });
});

it('finds overlaps of open tasks only', () => {
  const overlapping = (p: typeof planner) =>
    overlapsOf(taskEntries(tasksOn(p, TODAY)));
  expect(overlapping(planner)).toEqual([]);
  const moved = placeTask(planner, 'd', { date: TODAY, time: '16:25' });
  expect(
    overlapping(moved).map((o) => [o.first.id, o.second.id, o.end - o.start]),
  ).toEqual([['c', 'd', 35]]);
  // The task at 09:00 is done and does not count.
  const onDone = placeTask(planner, 'd', { date: TODAY, time: '09:00' });
  expect(overlapping(onDone)).toEqual([]);
});

describe('events next to tasks', () => {
  const task = (id: string, time: string, minutes: number) =>
    taskEntries([{ ...find('c'), id, time, minutes }]);
  const event = (
    id: string,
    kind: 'event' | 'block' | 'reminder',
    start: number,
    end: number,
  ): Entry => ({
    id,
    title: id,
    start,
    end,
    event: {
      id,
      kind,
      title: id,
      date: TODAY,
      time: '00:00',
      end: null,
      dir: 'life',
    },
  });
  const pairs = (entries: Entry[]) =>
    overlapsOf(entries).map(({ first, second }) => first.id + second.id);

  it('a task inside a block is no overlap, across its edge it is', () => {
    const block = event('b', 'block', 600, 720);
    const inside = [...task('x', '10:00', 60), ...task('y', '11:30', 30)];
    expect(pairs([block, ...inside])).toEqual([]);
    expect(filledIn(block, [block, ...inside])).toBe(90);
    // Tasks that overlap fill the same minutes once
    expect(filledIn(block, [...inside, ...task('z', '10:30', 60)])).toBe(120);
    expect(pairs([block, ...task('x', '11:30', 60)])).toEqual(['bx']);
    expect(pairs([block, event('m', 'event', 600, 660)])).toHaveLength(1);
    expect(pairs([event('r', 'reminder', 610, 610), block])).toEqual([]);
  });

  it('moves the task and never the meeting', () => {
    const meeting = event('m', 'event', 630, 690);
    const [early] = task('x', '10:00', 60);
    const after = event('n', 'event', 700, 760);
    const entries = [...(early ? [early] : []), meeting, after];
    const [overlap] = overlapsOf(entries);
    if (!overlap) throw new Error('no overlap');
    // Past the second meeting too, on the next quarter of an hour
    expect(apartFrom(overlap, entries)).toMatchObject({
      task: { id: 'x' },
      start: 765,
    });
    expect(apartFrom(overlap, entries, 800)).toBeNull();
    const [both] = overlapsOf([meeting, event('n', 'event', 640, 700)]);
    expect(both && apartFrom(both, [])).toBeNull();
  });
});

it('puts touching tasks side by side', () => {
  const lanes = laneOut([
    { id: 'a', start: 0, end: 60 },
    { id: 'b', start: 30, end: 90 },
    { id: 'c', start: 60, end: 120 },
    { id: 'd', start: 120, end: 180 },
  ]).map(({ id, lane, lanes: all }) => [id, lane, all]);
  expect(lanes).toEqual([
    ['a', 0, 2],
    ['b', 1, 2],
    ['c', 0, 2],
    ['d', 0, 1],
  ]);
});

it('moves and resizes with the arrows inside the day', () => {
  const span = { start: 23 * 60, end: 24 * 60 };
  expect(nudge(span, -15, false)).toEqual({ time: '22:45', minutes: 60 });
  expect(nudge(span, 15, false)).toEqual({ time: '23:00', minutes: 60 });
  expect(nudge(span, -15, true)).toEqual({ time: '23:00', minutes: 45 });
  expect(nudge(span, 15, true)).toEqual({ time: '23:00', minutes: 60 });
  // The scale may go on into the night
  expect(nudge(span, 60, false, 15, 1560)).toEqual({
    time: '00:00',
    night: true,
    minutes: 60,
  });
  expect(nudge({ start: 0, end: 30 }, -30, true, 30).minutes).toBe(30);
});
