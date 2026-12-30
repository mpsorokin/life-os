import { expect, it } from 'vitest';
import { lostLinks, plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { eventsBetween, isHistory } from '../data/history.ts';
import { readPlanner } from '../data/migrate.ts';
import { planItem } from '../tasks/steps.ts';
import { openEvents, readinessOf, shownCountdown } from './countdowns.ts';
import { completeGoal, pauseGoal, removeGoal, saveGoal } from './goals.ts';
import {
  milestonesOn,
  milestoneStatus,
  preparationOf,
  reachMilestone,
  removeMilestone,
  saveMilestone,
} from './milestones.ts';
import type { Goal, GoalProgress, Milestone, Planner } from '../types.ts';

const TODAY = '2026-12-24';
const interview: Milestone = {
  id: 'interview',
  title: 'A mock interview',
  date: '2027-03-15',
  criterion: '',
  steps: ['job/cv', 'bigo/bigo-0'],
};
const job: Goal = {
  id: 'job',
  year: 2027,
  title: 'A job',
  why: '',
  color: '#000',
  skills: ['bigo'],
  steps: [
    { id: 'cv', text: 'CV', month: null, done: true },
    { id: 'offer', text: 'Offer', month: null, done: false },
  ],
  milestones: [interview],
};
const planner = saveGoal(
  { ...cleanStart(examplePlanner(TODAY), TODAY), goals: [] },
  job,
);
const goalOf = (p: Planner) => {
  const [goal] = p.goals;
  if (!goal) throw new Error('no goal');
  return goal;
};
const milestoneOf = (p: Planner) => goalOf(p).milestones?.[0];

it('a new date keeps the original one and all the steps', () => {
  const move = (p: Planner, date: string) =>
    saveMilestone(p, 'job', { ...interview, ...milestoneOf(p), date });
  const next = move(move(planner, '2027-03-20'), '2027-04-01');
  expect(milestoneOf(next)).toMatchObject({
    date: '2027-04-01',
    moved: ['2027-03-15', '2027-03-20'],
  });
  expect(goalOf(next).steps).toEqual(job.steps);
  expect(next.trees).toBe(planner.trees);
  expect(eventsBetween(planner, move(planner, '2027-03-20'))).toEqual([
    {
      kind: 'moved',
      goal: 'job',
      milestone: 'interview',
      from: '2027-03-15',
      to: '2027-03-20',
    },
  ]);
});

it('the day itself completes nothing', () => {
  expect(milestoneStatus(interview, '2027-03-01')).toBe('upcoming');
  expect(milestoneStatus(interview, '2027-03-08')).toBe('soon');
  expect(milestoneStatus(interview, '2027-03-15')).toBe('soon');
  expect(milestoneStatus(interview, '2027-03-16')).toBe('overdue');
  const reached = reachMilestone(planner, 'job', 'interview', '2027-03-16');
  expect(milestoneOf(reached)).toMatchObject({
    date: '2027-03-15',
    completed: '2027-03-16',
  });
  const events = eventsBetween(planner, reached);
  expect(events).toEqual([
    { kind: 'reached', goal: 'job', milestone: 'interview', done: true },
  ]);
  expect(isHistory([{ id: '1', at: 1, day: TODAY, where: '', events }])).toBe(
    true,
  );
});

it('is a countdown and stands in the calendar while its goal is active', () => {
  expect(shownCountdown(planner)).toMatchObject({
    id: 'interview',
    milestone: true,
  });
  const event = shownCountdown(planner);
  expect(event && readinessOf(planner, event, TODAY)).toMatchObject({
    done: 1,
    total: 2,
  });
  expect(milestonesOn(planner, '2027-03-15')).toHaveLength(1);
  const paused = pauseGoal(planner, 'job', true);
  expect(openEvents(paused)).toEqual([]);
  expect(milestonesOn(paused, '2027-03-15')).toEqual([]);
  expect(
    openEvents(reachMilestone(planner, 'job', 'interview', TODAY)),
  ).toEqual([]);
});

it('getting ready is one task, first its open steps', () => {
  const made = (id: string) => ({ id, created: TODAY });
  const place = { date: TODAY, time: null };
  const item = preparationOf(planner, goalOf(planner), interview);
  expect(item.links).toEqual({ step: { skill: 'bigo', step: 'bigo-0' } });

  const plain = saveMilestone(planner, 'job', { ...interview, steps: [] });
  const [milestone] = goalOf(plain).milestones ?? [];
  if (!milestone) throw new Error('no milestone');
  const own = preparationOf(plain, goalOf(plain), milestone);
  const twice = planItem(
    planItem(plain, own, place, made('a')),
    own,
    place,
    made('b'),
  );
  expect(twice.tasks).toHaveLength(1);
  expect(twice.tasks[0]?.prepares).toBe('interview');
  // The task outlives the milestone and the goal.
  for (const next of [
    removeMilestone(twice, 'job', 'interview'),
    removeGoal(twice, 'job'),
  ]) {
    expect(next.tasks).toHaveLength(1);
    expect(next.tasks[0]?.prepares).toBeUndefined();
  }
});

it('a deleted step leaves its milestone', () => {
  const next = saveGoal(planner, { ...goalOf(planner), steps: [] });
  expect(milestoneOf(next)?.steps).toEqual(['bigo/bigo-0']);
  expect(lostLinks(next)).toBe(0);
});

const PERIOD = { from: TODAY, to: null };
const KINDS: GoalProgress[] = [
  { kind: 'checklist' },
  { kind: 'roadmap' },
  { kind: 'numeric', target: 10, unit: 'books' },
  {
    kind: 'frequency',
    source: 'workouts',
    count: 'days',
    target: 3,
    ...PERIOD,
  },
  { kind: 'duration', source: 'focus', minutes: 60, ...PERIOD },
  { kind: 'value', source: 'weight', start: 80, target: 75, unit: '' },
  { kind: 'milestone' },
];

it('a file takes every way of counting and refuses a damaged one', () => {
  const withProgress = (progress: unknown) =>
    plannerError(
      JSON.parse(
        JSON.stringify({ ...planner, goals: [{ ...job, progress }] }),
      ) as Planner,
    );
  expect(KINDS.map(withProgress)).toEqual(KINDS.map(() => null));
  expect(withProgress({ kind: 'magic' })).toContain('“progress”');
  expect(withProgress({ kind: 'toString' })).toContain('“progress”');
  expect(withProgress({ kind: 'numeric', target: '10' })).toContain(
    '“progress”',
  );
  const done = completeGoal(planner, 'job', {
    date: TODAY,
    result: 'Offer',
    share: 1,
  });
  expect(plannerError(done)).toBeNull();
});

it('a goal from before the milestones is read as it was', () => {
  const { id, year, title, why, color, steps } = job;
  const old = { ...planner, goals: [{ id, year, title, why, color, steps }] };
  const read = readPlanner(JSON.parse(JSON.stringify(old)));
  expect(read?.goals.filter(({ id: own }) => own === id)).toEqual(old.goals);
  expect(read && plannerError(read)).toBeNull();
});
