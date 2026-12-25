import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import {
  deadlinesOn,
  inboxTasks,
  isOverdueTask,
  missedDeadlines,
  removeTask,
  tasksOfWeek,
  tasksOn,
  toggleTask,
} from '../planner.ts';
import { endRepeat, fallsOn, repeatTask, ruleLabel } from './repeats.ts';
import { placeTask } from './schedule.ts';
import type { Planner, RepeatRule, Task } from '../types.ts';

const MONDAY = '2026-12-21';
const empty: Planner = {
  ...cleanStart(examplePlanner(MONDAY), MONDAY),
  habits: [],
};
const task: Task = {
  id: 'new',
  title: 'Report',
  date: MONDAY,
  time: '10:00',
  dir: 'life',
  done: false,
};
const repeated = (
  rule: RepeatRule,
  change: Partial<Task> = {},
  until: string | null = null,
) => repeatTask(empty, { ...task, ...change }, rule, until, 'r');

// Days of a period the task falls on
const daysOf = (p: Planner, from: string, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const d = new Date(`${from}T12:00`);
    d.setDate(d.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }).filter((day) => tasksOn(p, day).length > 0);

describe('rules', () => {
  it('every other day up to a date', () => {
    const p = repeated({ unit: 'day', every: 2 }, {}, '2026-12-26');
    expect(daysOf(p, '2026-12-19', 14)).toEqual([
      '2026-12-21',
      '2026-12-23',
      '2026-12-25',
    ]);
  });

  it('every other week by weekdays, over the new year', () => {
    const p = repeated({ unit: 'week', every: 2, days: [1, 5] });
    expect(daysOf(p, MONDAY, 28)).toEqual([
      '2026-12-21',
      '2026-12-25',
      '2027-01-04',
      '2027-01-08',
    ]);
  });

  it('starts on the first fitting day', () => {
    const p = repeated({ unit: 'week', every: 1, days: [3] });
    expect(daysOf(p, MONDAY, 7)).toEqual(['2026-12-23']);
  });

  it('the 31st is the last day of a short month', () => {
    const [repeat] = repeated(
      { unit: 'month', every: 1 },
      { date: '2027-01-31' },
    ).repeats;
    if (!repeat) throw new Error('no repeat');
    const falls = (day: string) => fallsOn(repeat, day);
    expect(falls('2027-02-28')).toBe(true);
    expect(falls('2027-03-28')).toBe(false);
    expect(falls('2027-03-31')).toBe(true);
    // Changed from February on, it is still the last day.
    const later = repeatTask(
      { ...empty, repeats: [repeat] },
      { ...task, id: 'r@2027-02-28', date: '2027-02-28', title: 'Rent' },
      repeat.rule,
      null,
      'r2',
    );
    expect(tasksOn(later, '2027-03-31').map((t) => t.title)).toEqual(['Rent']);
    expect(tasksOn(later, '2027-03-28')).toEqual([]);
  });

  it('is told in words', () => {
    expect(ruleLabel({ unit: 'week', every: 2, days: [1, 3] })).toBe(
      'every 2 weeks: Mon, Wed',
    );
    expect(ruleLabel({ unit: 'year', every: 5 })).toBe('every 5 years');
    expect(ruleLabel({ unit: 'day', every: 1 })).toBe('every day');
  });
});

describe('occurrences', () => {
  const daily = repeated({ unit: 'day', every: 1 });
  const titles = (p: Planner, day: string) =>
    tasksOn(p, day).map((t) => [t.title, t.done]);

  it('closing one leaves the others open', () => {
    const next = toggleTask(daily, 'r@2026-12-22');
    expect(titles(next, '2026-12-22')).toEqual([['Report', true]]);
    expect(titles(next, '2026-12-23')).toEqual([['Report', false]]);
    expect(titles(toggleTask(next, 'r@2026-12-22'), '2026-12-22')).toEqual([
      ['Report', false],
    ]);
  });

  it('a moved one does not come back to its old day', () => {
    const next = placeTask(daily, 'r@2026-12-22', {
      date: '2027-03-01',
      time: null,
    });
    expect(titles(next, '2026-12-22')).toEqual([]);
    expect(titles(next, '2027-03-01')).toHaveLength(2);
  });

  it('one can be removed, stored or not', () => {
    expect(titles(removeTask(daily, 'r@2026-12-22'), '2026-12-22')).toEqual([]);
    const done = toggleTask(daily, 'r@2026-12-22');
    expect(titles(removeTask(done, 'r@2026-12-22'), '2026-12-22')).toEqual([]);
  });

  it('ending keeps the past and what is done', () => {
    const done = toggleTask(toggleTask(daily, 'r@2026-12-22'), 'r@2026-12-25');
    const next = endRepeat(done, 'r@2026-12-23');
    expect(daysOf(next, MONDAY, 10)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-25',
    ]);
    expect(endRepeat(daily, 'r@2026-12-21').repeats).toEqual([]);
  });

  it('a change from a day on keeps the past and skips what is done', () => {
    const done = toggleTask(daily, 'r@2026-12-24');
    const next = repeatTask(
      done,
      { ...task, id: 'r@2026-12-23', date: '2026-12-23', title: 'Summary' },
      { unit: 'day', every: 1 },
      null,
      'r2',
    );
    expect(titles(next, '2026-12-22')).toEqual([['Report', false]]);
    expect(titles(next, '2026-12-23')).toEqual([['Summary', false]]);
    expect(titles(next, '2026-12-24')).toEqual([['Report', true]]);
    expect(titles(next, '2026-12-25')).toEqual([['Summary', false]]);
  });

  it('a task that starts to repeat keeps its state and its time', () => {
    const before: Planner = {
      ...empty,
      tasks: [{ ...task, id: 'a', done: true }],
      time: [
        {
          id: 't',
          project: null,
          task: 'a',
          note: '',
          date: MONDAY,
          start: 0,
          end: 1,
        },
      ],
    };
    const next = repeatTask(
      before,
      { ...task, id: 'a', done: true },
      { unit: 'day', every: 1 },
      null,
      'r',
    );
    expect(titles(next, MONDAY)).toEqual([['Report', true]]);
    expect(titles(next, '2026-12-22')).toEqual([['Report', false]]);
    expect(next.time[0]?.task).toBe(`r@${MONDAY}`);
  });

  it('without a rule only this one is left', () => {
    const next = repeatTask(
      daily,
      { ...task, id: 'r@2026-12-23', date: '2026-12-23' },
      null,
      null,
      'alone',
    );
    expect(daysOf(next, MONDAY, 10)).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
    ]);
  });
});

describe('weeks and deadlines', () => {
  it('a weekly task belongs to a week and not to a day', () => {
    const p = repeated(
      { unit: 'week', every: 1 },
      { date: null, time: null, week: MONDAY },
    );
    expect(daysOf(p, MONDAY, 14)).toEqual([]);
    expect(tasksOfWeek(p, '2026-12-27').map((t) => t.id)).toEqual([
      'r@2026-12-21',
    ]);
    const done = toggleTask(p, 'r@2026-12-28');
    expect(tasksOfWeek(done, '2027-01-03').map((t) => t.done)).toEqual([true]);
    expect(inboxTasks(done)).toEqual([]);
  });

  it('a task moves from the week to a day and back', () => {
    const p = { ...empty, tasks: [{ ...task, date: null, week: MONDAY }] };
    const planned = placeTask(p, 'new', { date: '2026-12-23', time: null });
    expect(tasksOfWeek(planned, MONDAY)).toEqual([]);
    expect(tasksOn(planned, '2026-12-23')).toHaveLength(1);
    const back = placeTask(planned, 'new', {
      date: null,
      week: MONDAY,
      time: null,
    });
    expect(tasksOfWeek(back, MONDAY)).toHaveLength(1);
  });

  it('a deadline is seen on its day and after it', () => {
    const due = { date: '2026-12-23', time: '18:00' };
    const p = { ...empty, tasks: [{ ...task, date: null, due }] };
    expect(deadlinesOn(p, '2026-12-23')).toHaveLength(1);
    expect(deadlinesOn(p, '2026-12-24')).toEqual([]);
    expect(missedDeadlines(p, '2026-12-24')).toHaveLength(1);
    expect(missedDeadlines(p, '2026-12-23')).toEqual([]);
    const at = (time: string) => new Date(`2026-12-23T${time}`);
    expect(isOverdueTask({ ...task, due }, at('17:59'))).toBe(false);
    expect(isOverdueTask({ ...task, due }, at('18:01'))).toBe(true);
    expect(
      isOverdueTask({ ...task, due: { ...due, time: null } }, at('23:59')),
    ).toBe(false);
  });

  it('each occurrence has its own deadline', () => {
    const p = repeated(
      { unit: 'week', every: 1, days: [1] },
      { due: { date: '2026-12-23', time: '18:00' } },
    );
    expect(deadlinesOn(p, '2026-12-30').map((t) => t.id)).toEqual([
      'r@2026-12-28',
    ]);
  });
});
