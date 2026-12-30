import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { toggleTask } from '../planner.ts';
import { planItem } from '../tasks/steps.ts';
import { momentOf } from '../work/time.ts';
import { goalParts, lostSources, nextInTree, nextPart } from './goalParts.ts';
import { completeGoal, saveGoal, setGoalStep } from './goals.ts';
import { finishWorkout, workoutsInWeek } from './gym.ts';
import { planOfPart } from './milestones.ts';
import { countGoal, goalEntries, goalShare, percentOf } from './progress.ts';
import { findSkill, loopOf, removeSkill } from './skills.ts';
import type { Goal, Planner, Skill, TimeEntry } from '../types.ts';
import { itemOf } from './sets.ts';

const TODAY = '2026-12-24';
const empty: Planner = {
  ...cleanStart(examplePlanner(TODAY), TODAY),
  habits: [],
};
const goal = (extra: Partial<Goal> = {}, id = 'goal'): Goal => ({
  id,
  year: 2027,
  title: id,
  why: '',
  color: '#000',
  steps: [],
  ...extra,
});
const steps = (total: number, done: number, optional = 0) =>
  Array.from({ length: total }, (_, i) => ({
    id: `s${i}`,
    text: `Step ${i}`,
    month: null,
    done: i < done,
    ...(i >= total - optional && { optional: true }),
  }));
const share = (planner: Planner, target: Goal) =>
  percentOf(goalShare(planner, target));
const saved = (planner: Planner, id = 'goal') => {
  const found = planner.goals.find((other) => other.id === id);
  if (!found) throw new Error('no goal');
  return found;
};
const PERIOD = { from: '2026-12-01', to: '2026-12-31' };

describe('ways of counting', () => {
  it('a checklist: 21 of 50 is 42%, one more is 44%', () => {
    const planner = saveGoal(empty, goal({ steps: steps(50, 21) }));
    expect(share(planner, saved(planner))).toBe(42);
    const next = setGoalStep(planner, 'goal', 's21', true);
    expect(countGoal(next, saved(next))).toMatchObject({ done: 22, total: 50 });
    expect(share(next, saved(next))).toBe(44);
  });

  it('optional steps do not count, and no steps ask to be set up', () => {
    expect(countGoal(empty, goal({ steps: steps(4, 1, 2) }))).toMatchObject({
      done: 1,
      total: 2,
    });
    expect(countGoal(empty, goal())).toMatchObject({
      share: 0,
      problem: 'empty',
    });
  });

  it('a roadmap takes each step of the chosen skills once', () => {
    const target = goal({
      progress: { kind: 'roadmap' },
      skills: ['arrays', 'arrays', 'hash'],
      steps: steps(3, 3),
    });
    const total = ['arrays', 'hash'].flatMap(
      (id) => findSkill(empty, id)?.steps ?? [],
    ).length;
    expect(countGoal(empty, target)).toMatchObject({ done: 0, total });
  });

  it('a number adds up the records and stops at 100%', () => {
    const target = goal({
      progress: { kind: 'numeric', target: 100, unit: 'problems' },
      records: [
        { id: 'a', date: TODAY, value: 10.1 },
        { id: 'b', date: TODAY, value: 20.2 },
      ],
    });
    expect(countGoal(empty, target)).toMatchObject({ done: 30.3, total: 100 });
    const over = {
      ...target,
      records: [{ id: 'a', date: TODAY, value: 130 }],
    };
    expect(countGoal(empty, over)).toMatchObject({ done: 130, share: 1 });
  });

  it('a frequency tells every time from different days', () => {
    const workout = (id: string, date: string, done = true) => ({
      id,
      date,
      done,
      name: '',
      items: [],
    });
    const planner = {
      ...empty,
      workouts: [
        workout('1', '2026-12-10'),
        workout('2', '2026-12-10'),
        workout('3', '2026-12-31'),
        workout('4', '2027-01-01'),
        workout('5', '2026-12-11', false),
      ],
    };
    const by = (count: 'events' | 'days') =>
      countGoal(
        planner,
        goal({
          progress: {
            kind: 'frequency',
            source: 'workouts',
            count,
            target: 10,
            ...PERIOD,
          },
        }),
      ).done;
    expect([by('events'), by('days')]).toEqual([3, 2]);
  });

  it('a habit counts by its marks or by the days it was done', () => {
    const planner: Planner = {
      ...empty,
      habits: [
        {
          id: 'water',
          name: 'Water',
          color: '#000',
          rules: [
            {
              from: '2026-12-01',
              days: [1, 2, 3, 4, 5, 6, 7],
              target: 8,
              unit: 'glasses',
              source: 'manual',
            },
          ],
        },
      ],
      marks: { '2026-12-10': { water: 8 }, '2026-12-11': { water: 3 } },
    };
    const target = (count: 'events' | 'days', habit = 'water') =>
      goal({
        progress: {
          kind: 'frequency',
          source: 'habit',
          habit,
          count,
          target: 100,
          ...PERIOD,
        },
      });
    expect(countGoal(planner, target('events')).done).toBe(11);
    expect(countGoal(planner, target('days')).done).toBe(1);
    expect(lostSources(planner, target('days', 'gone'))).toEqual(['habit']);
  });

  it('a value goes up or down, and one at its target asks to confirm', () => {
    const weigh = (start: number, target: number) =>
      countGoal(
        { ...empty, weights: { '2026-12-01': 90, '2026-12-20': 78 } },
        goal({
          progress: {
            kind: 'value',
            source: 'weight',
            start,
            target,
            unit: '',
          },
        }),
      );
    expect(weigh(82, 74)).toMatchObject({ done: 78, share: 0.5 });
    expect(weigh(70, 86)).toMatchObject({ share: 0.5 });
    expect(weigh(76, 70)).toMatchObject({ share: 0 }); // further away
    expect(weigh(78, 78)).toMatchObject({ share: 0, problem: 'reached' });
    // The last by date, whatever the order they were written down in
    const measured = goal({
      progress: {
        kind: 'value',
        source: 'records',
        start: 0,
        target: 10,
        unit: '',
      },
      records: [
        { id: 'a', date: '2026-12-20', value: 4 },
        { id: 'b', date: '2026-12-10', value: 9 },
      ],
    });
    expect(countGoal(empty, measured).share).toBe(0.4);
  });

  it('a single result is there once it is confirmed', () => {
    const planner = saveGoal(empty, goal({ progress: { kind: 'milestone' } }));
    expect(share(planner, saved(planner))).toBe(0);
    const done = completeGoal(planner, 'goal', {
      date: TODAY,
      result: 'Released',
      share: 1,
    });
    expect(share(done, saved(done))).toBe(100);
  });

  it('a completed goal keeps the share it had', () => {
    const planner = completeGoal(
      saveGoal(empty, goal({ steps: steps(4, 2) })),
      'goal',
      { date: TODAY, result: '', share: 0.5 },
    );
    const later = setGoalStep(planner, 'goal', 's0', false);
    expect(goalShare(later, saved(later))).toBe(0.5);
  });

  it('199 of 200 is not 100%', () => {
    expect([percentOf(0.995), percentOf(1), percentOf(0)]).toEqual([
      99, 100, 0,
    ]);
  });
});

it('time of a task and of its project counts once', () => {
  const entry = (
    id: string,
    extra: Partial<TimeEntry>,
    end: string | null = '11:00',
  ): TimeEntry => ({
    id,
    project: null,
    note: '',
    date: TODAY,
    start: momentOf(TODAY, '10:00'),
    end: end === null ? null : momentOf(TODAY, end),
    ...extra,
  });
  const target = goal({
    steps: steps(1, 0),
    projects: ['site'],
    progress: { kind: 'duration', source: 'linked', minutes: 600, ...PERIOD },
  });
  const planner: Planner = {
    ...saveGoal(empty, target),
    tasks: [
      {
        id: 'task',
        title: '',
        date: TODAY,
        time: null,
        dir: 'life',
        done: false,
        project: 'site',
        goal: { goal: 'goal', step: 's0' },
      },
    ],
    time: [
      entry('both', { task: 'task', project: 'site' }),
      entry('project', { project: 'site' }),
      entry('task', { task: 'task' }),
      entry('other', { project: 'else' }),
      entry('running', { project: 'site' }, null),
    ],
  };
  expect(goalEntries(planner, target).map(({ id }) => id)).toEqual([
    'both',
    'project',
    'task',
  ]);
  expect(countGoal(planner, target)).toMatchObject({ done: 180, total: 600 });
});

describe('a workout and goals', () => {
  const roadmap = (id: string) =>
    goal({ progress: { kind: 'roadmap' }, skills: ['pullups'] }, id);
  const often = goal(
    {
      progress: {
        kind: 'frequency',
        source: 'workouts',
        count: 'events',
        target: 10,
        ...PERIOD,
      },
    },
    'often',
  );
  const start = [roadmap('one'), roadmap('two'), often].reduce(saveGoal, {
    ...empty,
    goals: [],
  });
  const workout = {
    id: 'w',
    date: TODAY,
    name: '',
    done: false,
    items: [itemOf('Pull-ups', 'Pull-ups', [6])],
  };
  const done = (planner: Planner) =>
    planner.goals.map((other) => countGoal(planner, other).done);

  it('moves each goal once, even if it is finished twice', () => {
    const once = finishWorkout(start, workout);
    expect(done(start)).toEqual([0, 0, 0]);
    expect(done(once)).toEqual([1, 1, 1]);
    expect(done(finishWorkout(once, workout))).toEqual([1, 1, 1]);
  });

  it('counts two of a day as one training day and two workouts', () => {
    const both = finishWorkout(finishWorkout(start, workout), {
      ...workout,
      id: 'w2',
    });
    expect(workoutsInWeek(both, TODAY)).toBe(1);
    expect(done(both)[2]).toBe(2);
    // A planned one that did not take place adds nothing.
    const planned = {
      ...both,
      tasks: [
        ...both.tasks,
        {
          ...{ id: 'own-t', title: 'Workout', date: TODAY, time: null },
          ...{ dir: 'gym' as const, done: false, training: {} },
        },
      ],
    };
    expect(done(planned)[2]).toBe(2);
  });

  it('keeps the step it has proved when a task is opened again', () => {
    const item = {
      title: 'Pull-ups',
      dir: 'gym' as const,
      links: { step: { skill: 'pullups', step: 'pullups-0' } },
    };
    const place = { date: TODAY, time: null };
    const planned = planItem(start, item, place, { id: 't', created: TODAY });
    const isDone = (planner: Planner) =>
      findSkill(planner, 'pullups')?.steps[0]?.done;
    // Without a workout the task was the only reason.
    const closed = toggleTask(planned, 't');
    expect(isDone(closed)).toBe(true);
    expect(isDone(toggleTask(closed, 't'))).toBe(false);

    const proved = toggleTask(finishWorkout(planned, workout), 't');
    expect(proved.tasks.find(({ id }) => id === 't')?.done).toBe(false);
    expect(isDone(proved)).toBe(true);
  });
});

describe('the next step', () => {
  it('takes the earliest month and leaves the optional ones for the end', () => {
    const [a, b, c] = steps(3, 0);
    if (!a || !b || !c) throw new Error('no steps');
    const target = goal({
      steps: [
        { ...a, month: 1, optional: true },
        { ...b, month: null },
        { ...c, month: 5 },
      ],
    });
    expect(nextPart(empty, target)?.text).toBe('Step 2');
  });

  it('says what a locked skill waits for', () => {
    const target = goal({ progress: { kind: 'roadmap' }, skills: ['dp'] });
    const next = nextPart(empty, target);
    expect(next?.of).toBe(findSkill(empty, 'dp')?.name);
    expect(next?.waits.length).toBeGreaterThan(0);
    const tree = empty.trees.find(({ id }) => id === 'algorithms');
    expect(tree && nextInTree(empty, tree)?.waits).toEqual([]);
  });

  it('is planned once: asked for again, its task moves', () => {
    const planner = saveGoal(empty, goal({ steps: steps(2, 0) }));
    const next = nextPart(planner, saved(planner));
    if (!next) throw new Error('no step');
    const plan = (p: Planner, id: string, date: string) =>
      planItem(
        p,
        planOfPart(next),
        { date, time: null },
        { id, created: TODAY },
      );
    const twice = plan(plan(planner, 'a', TODAY), 'b', '2026-12-30');
    expect(twice.tasks).toHaveLength(1);
    expect(twice.tasks[0]).toMatchObject({ id: 'a', date: '2026-12-30' });
  });
});

it('a removed skill stays in its goal as something to replace', () => {
  const planner = saveGoal(empty, goal({ skills: ['arrays', 'hash'] }));
  const next = removeSkill(planner, 'algorithms', 'hash');
  expect(lostSources(next, saved(next))).toEqual(['skill']);
  expect(goalParts(next, saved(next)).map(({ link }) => link.owner)).toEqual(
    findSkill(next, 'arrays')?.steps.map(() => 'arrays'),
  );
});

it('finds skills that wait for each other', () => {
  const skill = (id: string, ...requires: string[]): Skill => ({
    id,
    name: id,
    icon: 'star',
    note: '',
    requires,
    steps: [],
  });
  const skills = [skill('a', 'b'), skill('b', 'a'), skill('c', 'b')];
  const loops = skills.map((s) => loopOf(s, skills).map(({ id }) => id));
  expect(loops).toEqual([['a', 'b'], ['a', 'b'], []]);
});
