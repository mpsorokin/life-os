import { expect, it } from 'vitest';
import type { ReviewOutcome, WeekResult } from '@/entities/planner/index.ts';
import { compareWeeks, outcomeLabel } from './labels.ts';

const now: WeekResult = {
  tasks: { done: 24, total: 31 },
  habits: { done: 28.7, total: 35 },
  focus: 750,
  workouts: { done: 2, total: 3 },
  steps: 8,
};
const then: WeekResult = {
  tasks: { done: 18, total: 28 },
  habits: { done: 24.85, total: 35 },
  focus: 555,
  workouts: { done: 1, total: 3 },
  steps: 5,
};
const rows = (a: WeekResult, b: WeekResult) =>
  compareWeeks(a, b).map((row) => [row.now, row.then, row.change]);

it('compares two weeks and rounds at the end', () => {
  expect(rows(now, then)).toEqual([
    ['24 of 31', '18 of 28', '+6'],
    ['77.4%', '64.3%', '+13.1 pp'],
    ['12 h 30 min', '9 h 15 min', '+3 h 15 min'],
    ['82%', '71%', '+11 pp'],
    ['2 of 3', '1 of 3', '+1'],
    ['8', '5', '+3'],
  ]);
  expect(rows(then, now)[1]?.[2]).toBe('−13.1 pp');
  expect(rows(now, now).map(([, , change]) => change)).toEqual(
    Array(6).fill('same'),
  );
});

it('has no percentage without a plan and no number for what is not known', () => {
  const none: WeekResult = {
    tasks: { done: 0, total: 0 },
    habits: { done: 0, total: 0 },
    focus: 0,
    workouts: { done: 0, total: 3 },
    steps: null,
    partial: true,
  };
  expect(rows(now, none)).toEqual([
    ['24 of 31', 'No plan', '–'],
    ['77.4%', 'No plan', '–'],
    ['12 h 30 min', '0 min', '+12 h 30 min'],
    ['82%', 'None', '–'],
    ['2 of 3', '0 of 3', '+2'],
    ['8', 'Not known', '–'],
  ]);
});

it('says 100% only when nothing is left', () => {
  const almost = { ...now, tasks: { done: 2999, total: 3000 } };
  expect(rows(almost, then)[1]?.[0]).toBe('99.9%');
});

it('sums up what will be done', () => {
  const list = (count: number) => Array(count).fill({ title: 'x' }) as never[];
  const outcome: ReviewOutcome = {
    moved: list(4),
    added: [],
    inbox: list(2),
    someday: [],
    done: list(1),
    closed: list(1),
    skipped: [],
    left: [],
    pinned: list(3),
    milestones: [],
  };
  expect(outcomeLabel(outcome)).toBe(
    'Move 4 tasks, send 2 to the inbox, complete 1, pin 3 results.',
  );
  expect(
    outcomeLabel({ ...outcome, moved: [], inbox: [], done: [], pinned: [] }),
  ).toBe('Nothing changes in the plan.');
});
