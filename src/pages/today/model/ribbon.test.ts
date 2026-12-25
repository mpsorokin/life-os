import { expect, it } from 'vitest';
import {
  besideTasks,
  examplePlanner,
  tasksOn,
} from '@/entities/planner/index.ts';
import { laneFor, layoutRibbon } from './ribbon.ts';

const TODAY = '2026-12-24';
const tasks = tasksOn(examplePlanner(TODAY), TODAY);

it('runs from 7 to 23 and holds only tasks with a time', () => {
  const ribbon = layoutRibbon(tasks);
  expect([ribbon.from, ribbon.to]).toEqual([7 * 60, 23 * 60]);
  expect(ribbon.items.map((item) => item.task.id)).toEqual([
    'a',
    'b',
    'c',
    'd',
  ]);
});

it('grows for an early or a late task', () => {
  const ribbon = layoutRibbon(
    tasks.map((t) =>
      t.id === 'a'
        ? { ...t, time: '05:30' }
        : t.id === 'd'
          ? { ...t, time: '23:15' }
          : t,
    ),
  );
  // 23:15 and 75 minutes: the line goes on after midnight.
  expect([ribbon.from, ribbon.to]).toEqual([5 * 60, 25 * 60]);
});

it('gives events lanes of their own and does not drag them', () => {
  const planner = examplePlanner(TODAY);
  const beside = besideTasks(planner, TODAY);
  const ribbon = layoutRibbon(tasks, undefined, beside);
  expect(ribbon.fixed.map(({ id }) => id)).toEqual(['e2']);
  expect(ribbon.items).toHaveLength(4);
  // The label of the workout reaches the block, so they are not in one lane.
  const lane = (id: string) =>
    [...ribbon.items, ...ribbon.fixed].find((item) => item.id === id)?.lane;
  expect(lane('e2')).not.toBe(lane('d'));
});

it('a dragged task leaves a lane that is taken', () => {
  const ribbon = layoutRibbon(tasks);
  const c = ribbon.items.find((item) => item.task.id === 'c');
  if (!c) throw new Error('no task');
  const over = { start: c.start, end: c.end };
  expect(laneFor(over, c.lane, ribbon, 'd')).not.toBe(c.lane);
  expect(laneFor({ start: 420, end: 435 }, 0, layoutRibbon([]), 'd')).toBe(0);
});
