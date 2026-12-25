import { describe, expect, it } from 'vitest';
import {
  finishCountdown,
  openCountdowns,
  readinessOf,
  removeCountdown,
  saveCountdown,
  shownCountdown,
} from './countdowns.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import type { Countdown, Planner } from '../types.ts';

const TODAY = '2026-12-24'; // a Thursday
const empty = cleanStart(examplePlanner(TODAY), TODAY);
const ALL = [1, 2, 3, 4, 5, 6, 7];
const event = (
  id: string,
  date: string,
  extra: Partial<Countdown> = {},
): Countdown => ({ id, title: id, date, time: null, days: ALL, ...extra });
const planOf = (...countdowns: Countdown[]): Planner => ({
  ...empty,
  countdowns,
});

it('shows the nearest event or the pinned one', () => {
  const planner = planOf(
    event('trip', '2027-02-01'),
    event('exam', '2027-01-10'),
  );
  expect(shownCountdown(planner)?.id).toBe('exam');
  const pinned = saveCountdown(
    planner,
    event('trip', '2027-02-01', { pinned: true }),
  );
  expect(shownCountdown(pinned)?.id).toBe('trip');
  // Another one takes the pin.
  const other = saveCountdown(
    pinned,
    event('exam', '2027-01-10', { pinned: true }),
  );
  expect(other.countdowns.filter((c) => c.pinned).map((c) => c.id)).toEqual([
    'exam',
  ]);
  expect(shownCountdown(empty)).toBeNull();
});

it('a completed event gives way to the next one', () => {
  const planner = planOf(
    event('past', '2026-12-20', { pinned: true }),
    event('next', '2027-01-10'),
  );
  expect(shownCountdown(planner)?.id).toBe('past'); // it asks what to do
  const next = finishCountdown(planner, 'past');
  expect(shownCountdown(next)?.id).toBe('next');
  expect(next.countdowns).toHaveLength(2);
  expect(openCountdowns(removeCountdown(next, 'next'))).toEqual([]);
});

describe('readiness', () => {
  const steps = (count: number, done: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: String(i),
      text: String(i),
      month: null,
      done: i < done,
    }));
  const planner: Planner = {
    ...empty,
    goals: [
      {
        id: 'g',
        year: 2027,
        title: 'A job',
        why: '',
        color: '#000',
        steps: steps(21, 5),
      },
    ],
  };
  const link = { kind: 'goal' as const, id: 'g' };
  const ready = (date: string, extra: Partial<Countdown> = {}) =>
    readinessOf(planner, event('e', date, { link, ...extra }), TODAY);

  it('rounds the pace up', () => {
    // 16 steps for the 12 days from today to 4 January
    expect(ready('2027-01-05')).toMatchObject({
      title: 'A job',
      done: 5,
      total: 21,
      left: 16,
      days: 12,
      perDay: 2,
    });
  });

  it('counts only the days to prepare on', () => {
    expect(ready('2027-01-05', { days: [6, 7] })).toMatchObject({
      days: 4,
      perDay: 4,
    });
  });

  it('has no pace without days or without anything left', () => {
    for (const date of [TODAY, '2026-12-20'])
      expect(ready(date)).toMatchObject({ days: 0, perDay: null });
    const [goal] = planner.goals;
    if (!goal) throw new Error('no goal');
    expect(
      readinessOf(
        { ...planner, goals: [{ ...goal, steps: steps(2, 2) }] },
        event('e', '2027-01-05', { link }),
        TODAY,
      ),
    ).toMatchObject({ left: 0, perDay: null });
  });

  it('leaves repeating tasks of a project out, done or not', () => {
    const task = {
      date: TODAY,
      time: null,
      dir: 'life',
      project: 'p',
    } as const;
    const project = {
      id: 'p',
      name: 'Site',
      client: '',
      color: '#000',
      rate: null,
      currency: 'EUR',
      archived: false,
    } as const;
    const ready = readinessOf(
      {
        ...empty,
        projects: [project],
        tasks: [
          { ...task, id: 'own', title: 'Design', done: false },
          { ...task, id: `r@${TODAY}`, title: 'Stand-up', done: true },
        ],
      },
      event('e', '2027-01-05', { link: { kind: 'project', id: 'p' } }),
      TODAY,
    );
    expect(ready).toMatchObject({ done: 0, total: 1 });
  });

  it('is not shown without a link or if its goal is gone', () => {
    expect(ready('2027-01-05', { link: undefined })).toBeNull();
    expect(
      ready('2027-01-05', { link: { kind: 'project', id: 'gone' } }),
    ).toBeNull();
  });
});
