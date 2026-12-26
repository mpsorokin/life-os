import { expect, it } from 'vitest';
import { lostLinks, plannerError } from './check.ts';
import { examplePlanner } from './example.ts';
import { removeHabit } from '../growth/habits.ts';
import { removeTask } from '../planner.ts';
import type { Planner } from '../types.ts';

const planner = examplePlanner('2026-12-24');
const [task] = planner.tasks;
const [entry] = planner.time;
if (!task || !entry) throw new Error('the example has changed');
// Any value in place of a right one
const spoiled = (parts: Record<string, unknown>) =>
  plannerError({ ...planner, ...parts });

it('takes the whole example, as it is in a file', () => {
  expect(plannerError(JSON.parse(JSON.stringify(planner)) as Planner)).toBe(
    null,
  );
  expect(lostLinks(planner)).toBe(0);
});

it('names what is wrong', () => {
  const named = `(${task.title})`;
  expect(spoiled({ tasks: [{ ...task, date: '2026-02-30' }] })).toBe(
    `Task 1 ${named} has a wrong “date”`,
  );
  expect(spoiled({ tasks: [{ ...task, dir: 'other' }] })).toContain('“dir”');
  expect(spoiled({ tasks: [task, task] })).toBe(
    `Task 2 ${named} is there twice`,
  );
  expect(spoiled({ tasks: [null] })).toBe('Task 1 is damaged');
  expect(spoiled({ weights: { today: 80 } })).toBe('“weights” is damaged');
  expect(spoiled({ marks: { '2026-12-24': { gym: '1' } } })).toBe(
    '“marks” is damaged',
  );
  expect(
    spoiled({
      time: [
        { ...entry, end: null },
        { ...entry, id: 'other', end: null },
      ],
    }),
  ).toBe('Two timers run at once');
});

it('takes up to three different results of a week that starts on Monday', () => {
  const week = (day: string, ids: string[]) =>
    spoiled({ priorities: { [day]: ids } });
  expect(week('2026-12-21', ['a', 'b', 'c'])).toBeNull();
  expect(week('2026-12-21', ['a', 'b', 'c', 'd'])).toContain('“priorities”');
  expect(week('2026-12-21', ['a', 'a'])).toContain('“priorities”');
  expect(week('2026-12-22', ['a'])).toContain('“priorities”');
});

it('takes a planner after deletions', () => {
  const next = removeHabit(removeTask(planner, task.id), 'gym');
  expect(plannerError(next)).toBe(null);
  expect(
    lostLinks({ ...planner, tasks: [{ ...task, project: 'gone' }] }),
  ).toBeGreaterThan(0);
});
