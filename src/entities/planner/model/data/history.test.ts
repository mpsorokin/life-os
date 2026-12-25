import { describe, expect, it } from 'vitest';
import { moveCard } from '../work/board.ts';
import { cleanStart, examplePlanner } from './example.ts';
import { finishWorkout } from '../growth/gym.ts';
import {
  doneTimes,
  eventsBetween,
  isHistory,
  lastingChanges,
  type PlanChange,
  type PlanEvent,
} from './history.ts';
import { removeTask, saveTask, toggleTask } from '../planner.ts';
import { repeatTask } from '../tasks/repeats.ts';
import { placeTask } from '../tasks/schedule.ts';
import type { Planner, Task } from '../types.ts';
import { itemOf } from '../growth/sets.ts';

const TODAY = '2026-12-24';
const TOMORROW = '2026-12-25';
const task: Task = {
  id: 'own-task',
  title: 'Own',
  date: TODAY,
  time: '10:00',
  dir: 'life',
  done: false,
};
const plan = { date: TODAY, week: null, time: '10:00', minutes: 60, due: null };
const empty = cleanStart(examplePlanner(TODAY), TODAY);
const start = saveTask(empty, task);
const daily = repeatTask(
  empty,
  task,
  { unit: 'day', every: 1 },
  null,
  'own-repeat',
);

const change = (
  id: string,
  at: number,
  events: PlanEvent[],
  undoes?: string,
): PlanChange => ({ id, at, day: TODAY, where: '', events, undoes });

describe('events of a change', () => {
  it('a new task keeps its first plan', () => {
    expect(eventsBetween(empty, start)).toEqual([
      { kind: 'added', task: task.id, plan, stage: 'todo' },
    ]);
    expect(eventsBetween(start, start)).toEqual([]);
  });

  it('a move and a new length', () => {
    const place = { date: TOMORROW, time: '12:00', minutes: 30 };
    const moved = placeTask(start, task.id, place);
    const to = { ...plan, ...place };
    expect(eventsBetween(start, moved)).toEqual([
      { kind: 'planned', task: task.id, from: plan, to },
    ]);
    // Taken back, it leads to the old place.
    expect(eventsBetween(moved, start)).toEqual([
      { kind: 'planned', task: task.id, from: to, to: plan },
    ]);
  });

  it('the status from the list and from the board', () => {
    expect(eventsBetween(start, toggleTask(start, task.id))).toEqual([
      { kind: 'status', task: task.id, from: 'todo', to: 'done' },
    ]);
    const spot = { lane: undefined, column: 'doing', before: null };
    const doing = moveCard(start, task.id, spot, TODAY);
    expect(eventsBetween(start, doing)).toEqual([
      { kind: 'status', task: task.id, from: 'todo', to: 'doing' },
    ]);
  });

  it('a removed task keeps its title', () => {
    expect(eventsBetween(start, removeTask(start, task.id))).toEqual([
      { kind: 'removed', task: task.id, title: 'Own', dir: 'life' },
    ]);
  });

  it('one occurrence of a repeating task', () => {
    expect(eventsBetween(empty, daily)).toEqual([
      { kind: 'added', task: 'own-repeat', plan, stage: 'todo', repeats: true },
    ]);
    const id = `own-repeat@${TOMORROW}`;
    expect(eventsBetween(daily, toggleTask(daily, id))).toEqual([
      { kind: 'status', task: id, from: 'todo', to: 'done' },
    ]);
    expect(eventsBetween(daily, removeTask(daily, id))).toEqual([
      { kind: 'removed', task: id, title: 'Own', dir: 'life' },
    ]);
  });

  it('a step next to the task that closed it', () => {
    const goal = {
      id: 'own-goal',
      year: 2027,
      title: 'Goal',
      why: '',
      color: '#000',
      steps: [{ id: 's1', text: 'Step', month: null, done: false }],
    };
    const linked: Planner = {
      ...start,
      goals: [goal],
      tasks: [{ ...task, goal: { goal: goal.id, step: 's1' } }],
    };
    expect(eventsBetween(linked, toggleTask(linked, task.id))).toEqual([
      { kind: 'status', task: task.id, from: 'todo', to: 'done' },
      { kind: 'step', of: 'goal', owner: goal.id, step: 's1', done: true },
    ]);
  });

  it('a finished workout and the steps it closes', () => {
    const workout = {
      id: 'own-workout',
      date: '2026-12-23',
      name: 'Workout',
      done: false,
      items: [itemOf('Dips', 'Dips', [15])],
    };
    const events = eventsBetween(empty, finishWorkout(empty, workout));
    expect(events).toContainEqual({
      kind: 'workout',
      workout: workout.id,
      date: '2026-12-23',
      done: true,
    });
    expect(events.filter(({ kind }) => kind === 'step')).toHaveLength(2);
  });

  it('nothing about the example, but the own entries in it', () => {
    const example = examplePlanner(TODAY);
    const [first] = example.tasks;
    if (!first) throw new Error('the example has changed');
    expect(eventsBetween(example, toggleTask(example, first.id))).toEqual([]);
    expect(eventsBetween(example, cleanStart(example, TODAY))).toEqual([]);
    expect(eventsBetween(example, saveTask(example, task))).toHaveLength(1);
  });
});

describe('the outcome', () => {
  const done: PlanEvent = {
    kind: 'status',
    task: 'a',
    from: 'todo',
    to: 'done',
  };
  const opened: PlanEvent = { ...done, from: 'done', to: 'todo' };

  it('done, opened and done again is one result', () => {
    const changes = [
      change('1', 1, [done]),
      change('2', 2, [opened]),
      change('3', 3, [done]),
    ];
    expect([...doneTimes(changes)]).toEqual([['a', 3]]);
    expect([...doneTimes(changes.slice(0, 2))]).toEqual([]);
  });

  it('an undone change does not count', () => {
    const changes = [
      change('1', 1, [done]),
      change('2', 2, [opened]),
      change('3', 3, [done], '2'),
    ];
    expect(lastingChanges(changes).map(({ id }) => id)).toEqual(['1']);
    expect([...doneTimes(changes)]).toEqual([['a', 1]]);
  });

  it('refuses a damaged history', () => {
    const good = change('1', 1, [done]);
    expect(isHistory([good])).toBe(true);
    for (const bad of [
      null,
      [null],
      [good, good],
      [{ ...good, day: '2026-13-01' }],
      [{ ...good, at: null }],
      [{ ...good, events: [1] }],
    ])
      expect(isHistory(bad)).toBe(false);
  });
});
