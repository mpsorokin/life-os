import { expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { eventsBetween } from '../data/history.ts';
import {
  placeTasks,
  previewMove,
  sortInbox,
  type InboxFilter,
  type InboxOrder,
} from './inbox.ts';
import { setNote } from './notes.ts';
import {
  deadlinesUntil,
  inboxTasks,
  somedayTasks,
  toggleTask,
} from '../planner.ts';
import { placeTask } from './schedule.ts';
import type { Planner, Task } from '../types.ts';

const TODAY = '2026-12-24';
const MONDAY = '2026-12-21';
const example = examplePlanner(TODAY);
const empty = cleanStart(example, TODAY);
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  date: null,
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const planOf = (...tasks: Task[]): Planner => ({
  ...empty,
  projects: example.projects,
  tasks,
});
const ids = (tasks: Task[]) => tasks.map(({ id }) => id);
const due = (date: string) => ({ due: { date, time: null } });

it('holds open tasks without a day, a week or a delay', () => {
  const planner = planOf(
    task('plain'),
    task('project', { project: 'p1', ...due('2026-12-25') }),
    task('someday', { someday: true }),
    task('day', { date: TODAY }),
    task('week', { week: MONDAY }),
    task('done'),
  );
  const next = toggleTask(planner, 'done');
  expect(ids(inboxTasks(next))).toEqual(['plain', 'project']);
  expect(ids(somedayTasks(next))).toEqual(['someday']);
});

it('moves between a day, a week and someday, and keeps the rest', () => {
  const own = {
    project: 'p1',
    step: { skill: 'js', step: 'js-0' },
    ...due('2026-12-25'),
  };
  let planner = planOf(task('a', own));
  const at = () => planner.tasks[0];
  planner = placeTask(planner, 'a', { date: null, time: null, someday: true });
  expect(at()).toMatchObject({ ...own, someday: true });
  // A deadline still reminds of a task that was put off.
  expect(ids(deadlinesUntil(planner, TODAY, '2026-12-31'))).toEqual(['a']);
  planner = placeTask(planner, 'a', { date: TODAY, time: '10:00' });
  expect(at()).toMatchObject({ ...own, date: TODAY, time: '10:00' });
  expect(at()?.someday).toBeUndefined();
  planner = placeTask(planner, 'a', { date: null, week: MONDAY, time: null });
  expect(at()).toMatchObject({ ...own, date: null, time: null, week: MONDAY });
  planner = placeTask(planner, 'a', { date: null, time: null });
  expect(at()?.week).toBeUndefined();
  expect(ids(inboxTasks(planner))).toEqual(['a']);
});

it('sorts and filters', () => {
  const planner = planOf(
    task('new', { created: '2026-12-23', minutes: 30 }),
    task('unknown', { project: 'p2' }),
    task('old', { created: '2026-12-01', ...due('2027-01-10') }),
    task('soon', { created: '2026-12-10', project: 'p1', ...due(TODAY) }),
  );
  const sorted = (order: InboxOrder, filters?: InboxFilter[]) =>
    ids(sortInbox(planner, planner.tasks, order, filters));
  expect(sorted('due')).toEqual(['soon', 'old', 'new', 'unknown']);
  expect(sorted('age')).toEqual(['unknown', 'old', 'soon', 'new']);
  expect(sorted('project')).toEqual(['soon', 'unknown', 'new', 'old']);
  expect(sorted('due', ['noProject'])).toEqual(['old', 'new']);
  expect(sorted('due', ['due', 'noProject'])).toEqual(['old']);
  expect(sorted('due', ['noLength'])).toEqual(['soon', 'old', 'unknown']);
});

it('tells what moving several tasks leads to', () => {
  const planner = planOf(
    task('a', due('2026-12-24')),
    task('b'),
    task('there', { date: '2026-12-26', minutes: 90 }),
    task('done', { date: '2026-12-26', done: true }),
  );
  const place = { date: '2026-12-26', time: null };
  const { tasks, planned } = previewMove(planner, ['a', 'b'], place);
  expect(tasks.map(({ task: { id }, late }) => [id, late])).toEqual([
    ['a', true],
    ['b', false],
  ]);
  expect(planned).toEqual({ count: 1, minutes: 90 });
  const next = placeTasks(planner, ['a', 'b'], place);
  expect(next.tasks.slice(0, 2).map(({ date }) => date)).toEqual([
    '2026-12-26',
    '2026-12-26',
  ]);
  expect(next.tasks[0]?.due).toEqual(planner.tasks[0]?.due);
});

it('counts the days of the week in what is already planned for it', () => {
  const planner = planOf(
    task('a'),
    task('week', { week: MONDAY }),
    task('day', { date: '2026-12-26', minutes: 30 }),
    task('next', { date: '2026-12-28' }),
  );
  const place = { date: null, week: MONDAY, time: null };
  expect(previewMove(planner, ['a'], place).planned).toEqual({
    count: 2,
    minutes: 90,
  });
});

it('writes down in the history that a task was put off', () => {
  const planner = planOf(task('own'));
  const next = placeTask(planner, 'own', {
    date: null,
    time: null,
    someday: true,
  });
  expect(eventsBetween(planner, next)).toMatchObject([
    { kind: 'planned', task: 'own', to: { someday: true } },
  ]);
});

it('keeps one note a day', () => {
  const planner = setNote(empty, TODAY, 'Call the bank');
  expect(planner.notes).toEqual({ [TODAY]: 'Call the bank' });
  expect(setNote(planner, TODAY, 'Call the bank')).toBe(planner);
  expect(setNote(planner, TODAY, '  ').notes).toEqual({});
  expect(setNote(planner, '2026-12-25', 'x').notes[TODAY]).toBeDefined();
});
