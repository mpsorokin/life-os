import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { removeTask, saveTask, toggleTask } from '../planner.ts';
import {
  canFollow,
  followTask,
  isMovedOut,
  pinStep,
  pinTask,
  prioritiesOf,
  priorityCandidates,
  priorityTotal,
  raisePriority,
  unpinTask,
} from './priorities.ts';
import { findTask, repeatTask } from './repeats.ts';
import { placeTask } from './schedule.ts';
import type { Planner, Task } from '../types.ts';

const TODAY = '2026-12-24';
const MONDAY = '2026-12-21';
const NEXT = '2026-12-28';
const example = examplePlanner(TODAY);
const empty = cleanStart(example, TODAY);
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  date: null,
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const planOf = (...tasks: Task[]): Planner => ({ ...empty, tasks });
const pinAll = (planner: Planner, ...ids: string[]) =>
  ids.reduce((next, id) => pinTask(next, MONDAY, id), planner);
const ids = (planner: Planner, monday = MONDAY) =>
  prioritiesOf(planner, monday).map(({ id }) => id);
const four = planOf(
  ...['1', '2', '3', '4'].map((id) => task(id, { week: MONDAY })),
);

describe('the top three of a week', () => {
  it('counts from what was chosen', () => {
    const two = pinAll(four, '1', '2');
    expect(priorityTotal(toggleTask(two, '1'), MONDAY)).toEqual({
      done: 1,
      total: 2,
    });
    const three = pinTask(two, MONDAY, '3');
    expect(priorityTotal(toggleTask(three, '3'), MONDAY).total).toBe(3);
    expect(priorityTotal(empty, MONDAY)).toEqual({ done: 0, total: 0 });
  });

  it('takes a fourth one only in the place of another', () => {
    const three = pinAll(four, '1', '2', '3');
    expect(pinTask(three, MONDAY, '4')).toBe(three);
    const next = pinTask(three, MONDAY, '4', '2');
    expect(ids(next)).toEqual(['1', '4', '3']);
    expect(findTask(next, '2')).toEqual(findTask(four, '2'));
    expect(pinTask(three, MONDAY, '1')).toBe(three);
  });

  it('plans a task from elsewhere for the week and keeps the rest of it', () => {
    const due = { date: '2027-01-10', time: null };
    const own = { project: 'p', goal: { goal: 'g', step: 's' }, due };
    const planner = planOf(
      task('inbox', own),
      task('later', { date: '2027-01-05', time: '10:00' }),
      task('put off', { someday: true }),
      task('day', { date: '2026-12-26', time: '09:00' }),
    );
    expect(findTask(pinAll(planner, 'inbox'), 'inbox')).toMatchObject({
      ...own,
      week: MONDAY,
    });
    expect(findTask(pinAll(planner, 'later'), 'later')).toMatchObject({
      date: null,
      time: null,
      week: MONDAY,
    });
    expect(
      findTask(pinAll(planner, 'put off'), 'put off')?.someday,
    ).toBeUndefined();
    // Already in the week: the day and the hour stay.
    expect(findTask(pinAll(planner, 'day'), 'day')?.time).toBe('09:00');
  });

  it('keeps the task when it is no longer chosen, and forgets a deleted one', () => {
    const two = pinAll(four, '1', '2');
    const less = unpinTask(two, MONDAY, '1');
    expect(ids(less)).toEqual(['2']);
    expect(less.tasks).toEqual(four.tasks);
    expect(removeTask(two, '1').priorities[MONDAY]).toEqual(['2']);
  });

  it('changes the order', () => {
    const three = pinAll(four, '1', '2', '3');
    expect(ids(raisePriority(three, MONDAY, '3'))).toEqual(['1', '3', '2']);
    expect(raisePriority(three, MONDAY, '1')).toBe(three);
  });

  it('holds one occurrence of a repeating task', () => {
    const daily = repeatTask(
      planOf(task('a', { date: TODAY })),
      task('a', { date: TODAY }),
      { unit: 'day', every: 1 },
      null,
      'r',
    );
    const pinned = pinAll(daily, 'r@2026-12-25');
    expect(pinned.tasks).toEqual([]); // no copy is made to show it
    const other = toggleTask(pinned, 'r@2026-12-26');
    expect(priorityTotal(other, MONDAY).done).toBe(0);
    expect(priorityTotal(toggleTask(other, 'r@2026-12-25'), MONDAY).done).toBe(
      1,
    );
  });

  it('follows a task that starts to repeat', () => {
    const own = task('1', { week: MONDAY });
    const next = repeatTask(
      pinAll(four, '1'),
      own,
      { unit: 'week', every: 1 },
      null,
      'r',
    );
    expect(ids(next)).toEqual([`r@${MONDAY}`]);
  });
});

describe('a task moved out of the week', () => {
  const later = { date: '2026-12-30', time: null };
  const moved = placeTask(pinAll(four, '1', '2'), '1', later);
  const [first] = prioritiesOf(moved, MONDAY);
  if (!first) throw new Error('not chosen');

  it('stays until the user decides and is not a result of this week', () => {
    expect(isMovedOut(first, MONDAY)).toBe(true);
    expect(priorityTotal(toggleTask(moved, '1'), MONDAY)).toEqual({
      done: 0,
      total: 2,
    });
  });

  it('goes to the new week, the place is free', () => {
    expect(canFollow(moved, first)).toBe(true);
    const next = followTask(moved, MONDAY, '1', TODAY);
    expect([ids(next), ids(next, NEXT)]).toEqual([['2'], ['1']]);
    expect(findTask(next, '1')?.date).toBe('2026-12-30');
  });

  it('is still written down in a week that has passed', () => {
    const next = followTask(moved, MONDAY, '1', '2026-12-29');
    expect([ids(next), ids(next, NEXT)]).toEqual([['1', '2'], ['1']]);
  });

  it('has nowhere to go without a week or a free place', () => {
    const back = placeTask(moved, '1', { date: null, time: null });
    const inbox = findTask(back, '1');
    expect(inbox && canFollow(back, inbox)).toBe(false);
    const full = { ...moved, priorities: { [NEXT]: ['2', '3', '4'] } };
    expect(canFollow(full, first)).toBe(false);
  });
});

describe('a step as a result', () => {
  const link = { kind: 'goal' as const, owner: 'g2', step: 'g2-0' };
  const made = (id: string) => ({ id, created: TODAY });
  const bare = { ...example, priorities: {} };
  const linked = (planner: Planner) =>
    planner.tasks.filter((t) => t.goal?.step === 'g2-0');

  it('gets one task for the week', () => {
    const next = pinStep(bare, MONDAY, link, made('new'));
    expect(linked(next)).toMatchObject([
      { id: 'new', title: 'Run three times a week', week: MONDAY },
    ]);
    const again = pinStep(
      unpinTask(next, MONDAY, 'new'),
      MONDAY,
      link,
      made('other'),
    );
    expect(linked(again)).toHaveLength(1);
    expect(ids(again)).toEqual(['new']);
  });

  it('uses the task it has', () => {
    const own = task('own', { goal: { goal: 'g2', step: 'g2-0' } });
    const next = pinStep(saveTask(bare, own), MONDAY, link, made('new'));
    expect(linked(next).map(({ id }) => id)).toEqual(['own']);
    expect(ids(next)).toEqual(['own']);
  });

  it('makes no task without a place for it', () => {
    const full = pinAll(bare, 'c', 'd', 'e');
    expect(pinStep(full, MONDAY, link, made('new'))).toBe(full);
    const next = pinStep(full, MONDAY, link, made('new'), 'd');
    expect(ids(next)).toEqual(['c', 'new', 'e']);
  });

  it('closes the step of a roadmap', () => {
    const next = pinStep(
      bare,
      MONDAY,
      { kind: 'skill', owner: 'react', step: 'react-3' },
      made('new'),
    );
    expect(findTask(next, 'new')).toMatchObject({
      dir: 'front',
      step: { skill: 'react', step: 'react-3' },
    });
  });
});

describe('what can be chosen', () => {
  const groups = (planner: Planner, query = '') =>
    Object.fromEntries(
      priorityCandidates(planner, MONDAY, query).map(({ name, items }) => [
        name,
        items.map(({ id }) => id),
      ]),
    );
  const planner = planOf(
    task('week', { week: MONDAY }),
    task('day', { date: TODAY }),
    task('inbox'),
    task('left', { week: '2026-12-14' }),
    task('later', { date: '2027-02-01' }),
    task('put off', { someday: true }),
    task('done', { done: true }),
  );

  it('shows what is near and finds the rest by words', () => {
    expect(groups(planner)).toEqual({
      'This week': ['week', 'day'],
      Inbox: ['inbox'],
      'Left from earlier': ['left'],
    });
    expect(groups(planner, 'task')['Later and someday']).toEqual([
      'later',
      'put off',
    ]);
    expect(groups(pinAll(planner, 'week'))['This week']).toEqual(['day']);
  });

  it('lists a step until it has a task', () => {
    const step = groups(example, 'three times')['Goal steps'];
    expect(step).toEqual(['g2/g2-0']);
    const planned = saveTask(
      example,
      task('run', { goal: { goal: 'g2', step: 'g2-0' } }),
    );
    expect(groups(planned, 'three times')).toEqual({});
  });
});
