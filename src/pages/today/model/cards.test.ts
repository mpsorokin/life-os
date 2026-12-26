import { describe, expect, it } from 'vitest';
import {
  cleanStart,
  dayTotal,
  deadlinesUntil,
  examplePlanner,
  saveTask,
  setMark,
  shareOf,
  toggleTask,
  type Habit,
  type PlanChange,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  activeGoals,
  comingDays,
  dayLists,
  nextTimed,
  recentActivity,
  totalLabel,
  weekProgress,
  yearProgress,
} from './cards.ts';

const TODAY = '2026-12-24'; // a Thursday
const example = examplePlanner(TODAY);
const empty: Planner = {
  ...cleanStart(example, TODAY),
  habits: [],
  trees: [],
};
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  date: null,
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const planOf = (...tasks: Task[]): Planner => ({ ...empty, tasks });
const ids = (tasks: Task[]) => tasks.map(({ id }) => id);

describe('the lists of a day', () => {
  const due = (date: string) => ({ due: { date, time: null } });
  const lists = (planner: Planner, day = TODAY) => {
    const { tasks, deadlines, ofWeek } = dayLists(planner, day, TODAY);
    return [ids(tasks), ids(deadlines), ids(ofWeek)];
  };

  it('gives one row to a task with several reasons', () => {
    const planner = planOf(
      task('today', { date: TODAY, ...due(TODAY) }),
      task('late', due('2026-12-20')),
      task('week', { week: '2026-12-21', ...due(TODAY) }),
      task('left', { week: '2026-12-14', ...due('2026-12-18') }),
    );
    expect(lists(planner)).toEqual([['today'], ['left', 'late', 'week'], []]);
    // Done, it leaves the deadlines and stays among the tasks of the week.
    expect(lists(toggleTask(planner, 'week'))).toEqual([
      ['today'],
      ['left', 'late'],
      ['week'],
    ]);
  });

  it('keeps what is overdue for today only', () => {
    const planner = planOf(task('late', due('2026-12-20')));
    expect(lists(planner, '2026-12-25')).toEqual([[], [], []]);
  });

  it('counts a task due today once in the total', () => {
    const planner = planOf(task('today', { date: TODAY, ...due(TODAY) }));
    expect(dayTotal(planner, TODAY)).toEqual({ done: 0, total: 1 });
    expect(shareOf(toggleTask(planner, 'today'), TODAY)).toBe(1);
  });
});

it('explains the percentage of the day', () => {
  const habit: Habit = {
    id: 'h',
    name: 'Water',
    color: '#000',
    rules: [
      {
        from: TODAY,
        days: [1, 2, 3, 4, 5, 6, 7],
        target: 2,
        unit: null,
        source: 'manual',
      },
    ],
  };
  const planner = setMark(
    {
      ...planOf(
        task('a', { date: TODAY, done: true }),
        task('b', { date: TODAY, done: true }),
        task('c', { date: TODAY }),
      ),
      habits: [habit],
    },
    habit,
    TODAY,
    1,
  );
  expect(shareOf(planner, TODAY)).toBe(0.625);
  expect(totalLabel(planner, TODAY)).toBe(
    '2.5 of 4 done. A habit done in part counts by its share.',
  );
  expect(totalLabel(setMark(planner, habit, TODAY, 2), TODAY)).toBe(
    '3 of 4 done.',
  );
  expect(totalLabel(empty, TODAY)).toBe('Nothing is planned for this day.');
});

it('finds the nearest task with a time', () => {
  const planner = planOf(
    task('past', { date: TODAY, time: '09:00' }),
    task('done', { date: TODAY, time: '15:00', done: true }),
    task('later', { date: TODAY, time: '16:00' }),
    task('early', { date: '2026-12-26', time: '08:00' }),
  );
  expect(nextTimed(planner, TODAY, 14 * 60)).toMatchObject({
    task: { id: 'later' },
    start: 16 * 60,
  });
  expect(nextTimed(planner, TODAY, 16 * 60)?.id).toBe('later'); // right now
  expect(nextTimed(planner, TODAY, 17 * 60)).toMatchObject({
    task: { id: 'early' },
    day: '2026-12-26',
  });
  expect(nextTimed(empty, TODAY, 0)).toBeNull();
});

it('looks ahead by days, those without a time last', () => {
  const planner = planOf(
    task('today', { date: TODAY }),
    task('any', { date: '2026-12-25' }),
    task('at', { date: '2026-12-25', time: '18:00' }),
    task('done', { date: '2026-12-26', done: true }),
    task('last', { date: '2026-12-27' }),
    task('far', { date: '2026-12-28' }),
  );
  expect(
    comingDays(planner, TODAY, 3).map(({ day, tasks }) => [day, ids(tasks)]),
  ).toEqual([
    ['2026-12-25', ['at', 'any']],
    ['2026-12-27', ['last']],
  ]);
});

it('collects deadlines with the overdue ones and repeats', () => {
  const planner: Planner = {
    ...planOf(
      task('soon', { due: { date: '2026-12-26', time: null } }),
      task('late', { due: { date: '2026-12-01', time: null } }),
      task('far', { due: { date: '2027-02-01', time: null } }),
      task('done', { done: true, due: { date: TODAY, time: null } }),
    ),
    repeats: [
      {
        id: 'r',
        rule: { unit: 'week', every: 1, days: [5] },
        start: '2026-12-25',
        until: null,
        skip: [],
        weekly: false,
        due: { after: 0, time: null },
        task: { title: 'report', time: null, dir: 'life' },
      },
    ],
  };
  expect(ids(deadlinesUntil(planner, TODAY, '2026-12-31'))).toEqual([
    'late',
    'r@2026-12-25',
    'soon',
  ]);
});

it('counts the week of the chosen day, tasks and habits apart', () => {
  const planner = planOf(
    task('a', { date: '2026-12-21', done: true }),
    task('b', { week: '2026-12-21' }),
    task('c', { date: '2026-12-28' }),
  );
  expect(weekProgress(planner, TODAY, TODAY)).toEqual({
    tasks: { done: 1, total: 2 },
    habits: { done: 0, total: 0 },
    weekly: { done: 0, total: 0 },
  });
  expect(weekProgress(planner, '2026-12-30', TODAY).tasks.total).toBe(1);
});

it('picks up to three goals and the next step of each', () => {
  const titles = (pinned?: string[]) =>
    activeGoals(example, TODAY, pinned).map(({ goal, step }) => [
      goal.id,
      step?.text,
    ]);
  expect(titles()).toEqual([
    ['g1', 'Go through five interviews'],
    ['g2', 'Run three times a week'],
    ['g3', 'Finish the sixth'],
  ]);
  expect(titles(['g2'])).toEqual([['g2', 'Run three times a week']]);
  // The order is the user's own.
  expect(titles(['g3', 'g1']).map(([id]) => id)).toEqual(['g3', 'g1']);
  expect(titles(['deleted'])).toHaveLength(3);
  const planned = saveTask(
    example,
    task('run', { goal: { goal: 'g2', step: 'g2-0' } }),
  );
  expect(activeGoals(planned, TODAY, ['g2'])[0]?.planned?.id).toBe('run');
});

it('knows leap years', () => {
  expect(yearProgress('2028-12-31')).toEqual({
    year: 2028,
    passed: 365,
    total: 366,
    left: 1,
  });
  expect(yearProgress('2027-01-01')).toMatchObject({ passed: 0, total: 365 });
});

it('lists the last changes without the undone ones', () => {
  const plan = { date: null, week: null, time: null, minutes: 60, due: null };
  const change = (
    id: string,
    at: number,
    events: PlanChange['events'],
    undoes?: string,
  ): PlanChange => ({
    id,
    at,
    day: TODAY,
    where: '',
    events,
    ...(undoes && { undoes }),
  });
  const status = (id: string, from: 'todo' | 'done', to: 'todo' | 'done') => ({
    kind: 'status' as const,
    task: id,
    from,
    to,
  });
  const rows = recentActivity(
    planOf(task('a')),
    [
      change('1', 1, [{ kind: 'added', task: 'a', plan, stage: 'todo' }]),
      change('2', 2, [status('a', 'todo', 'done')]),
      change('3', 3, [status('a', 'done', 'todo')], '2'),
      change('4', 4, [{ kind: 'removed', task: 'b', title: 'B', dir: 'life' }]),
      change('5', 5, [status('b', 'todo', 'done')]), // has no title any more
    ],
    5,
  );
  expect(rows.map(({ what, title, task: id }) => [what, title, id])).toEqual([
    ['Removed', 'B', null],
    ['Added', 'a', 'a'],
  ]);
});
