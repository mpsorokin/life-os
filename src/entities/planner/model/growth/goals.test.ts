import { expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { focusOn, saveFocus } from './focus.ts';
import { goalYear, removeGoal, saveGoal } from './goals.ts';
import { goalShare } from './progress.ts';
import { isCourse } from './course.ts';
import { saveTask, toggleTask } from '../planner.ts';

const TODAY = '2026-12-24';
const planner = saveTask(examplePlanner(TODAY), {
  id: 'new',
  title: 'CV',
  date: TODAY,
  time: null,
  dir: 'life',
  done: false,
  goal: { goal: 'g1', step: 'g1-1' },
});
const goal = planner.goals[0];
if (!goal) throw new Error('no goal');

it('from November on, goals are for the next year', () => {
  expect(goalYear('2026-10-31')).toBe(2026);
  expect(goalYear('2026-11-01')).toBe(2027);
});

it('a task closes its goal step and opens it again', () => {
  const closed = toggleTask(planner, 'new');
  expect(closed.goals[0]?.steps[1]?.done).toBe(true);
  expect(closed.goals[0] && goalShare(closed, closed.goals[0])).toBeCloseTo(
    2 / 3,
  );
  expect(toggleTask(closed, 'new')).toEqual(planner);
});

it('a task outlives the goal or step it pointed to', () => {
  const last = (p: typeof planner) => p.tasks.at(-1);
  expect(last(removeGoal(planner, 'g1'))).toMatchObject({
    id: 'new',
    goal: undefined,
  });
  expect(last(saveGoal(planner, { ...goal, steps: [] }))?.goal).toBeUndefined();
  expect(last(saveGoal(planner, goal))?.goal).toEqual({
    goal: 'g1',
    step: 'g1-1',
  });
});

it('a focus session saved twice counts once', () => {
  const session = { id: 'mine-1', date: TODAY, minutes: 50 };
  const twice = saveFocus(saveFocus(planner, session), session);
  expect(focusOn(twice, TODAY)).toBe(75);
  const clean = cleanStart(twice, TODAY);
  expect(focusOn(clean, TODAY)).toBe(50);
  expect(clean.goals.filter(({ id }) => !isCourse(id))).toEqual([]);
});
