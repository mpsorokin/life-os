// The review of a week. Its choices live in a draft and are carried out together
// at the end, so leaving it halfway changes nothing in the plan.
import {
  addDays,
  isDay,
  mondayOf,
  planDay,
  upsert,
  weekOf,
} from '@/shared/lib/index.ts';
import type { PlanChange } from '../data/history.ts';
import { goalParts, type GoalPart } from '../growth/goalParts.ts';
import { openMilestones, saveMilestone } from '../growth/milestones.ts';
import { habitResults } from '../growth/habits.ts';
import { countGoal, goalTasksInWeek } from '../growth/progress.ts';
import { removeTask, tasksOn, toggleTask } from '../planner.ts';
import {
  MAX_PRIORITIES,
  prioritiesOf,
  weekOfTask,
} from '../tasks/priorities.ts';
import { findTask, repeatOf } from '../tasks/repeats.ts';
import { minutesOf, placeTask, type Place } from '../tasks/schedule.ts';
import { planItem, stepItem, taskOfStep } from '../tasks/steps.ts';
import type {
  Goal,
  Planner,
  Review,
  ReviewChoice,
  ReviewItem,
  ReviewOutcome,
  ReviewPlan,
  ReviewTarget,
  ReviewTask,
  Task,
} from '../types.ts';
import {
  goalStepsIn,
  isEmptyWeek,
  tasksInWeek,
  weekPlan,
  weekResult,
} from './week.ts';

export const MAX_REVIEW_NOTE = 300;

export const reviewOf = (planner: Planner, monday: string) =>
  planner.reviews.find(({ id }) => id === monday);

// The week that gets what was not done: never one that has passed
export function nextWeek(monday: string, today: string): string {
  const next = addDays(monday, 7);
  const current = mondayOf(today);
  return next < current ? current : next;
}

/* The draft */

// Puts the plan of the week and its result aside. A review that is there stays.
export function startReview(
  planner: Planner,
  changes: PlanChange[] | null,
  monday: string,
  at: number,
): Planner {
  if (reviewOf(planner, monday)) return planner;
  const today = planDay(at);
  const previous = addDays(monday, -7);
  const result = weekResult(planner, changes, monday, today);
  const review: Review = {
    id: monday,
    at,
    step: isEmptyWeek(result) ? 'next' : 'results',
    tasks: weekPlan(planner, changes, monday),
    result,
    before:
      reviewOf(planner, previous)?.result ??
      weekResult(planner, changes, previous, today),
    steps: goalStepsIn(planner, changes, monday),
    choices: {},
    plans: [],
    milestones: {},
    helped: '',
    change: '',
  };
  return { ...planner, reviews: upsert(planner.reviews, review) };
}

// Until the review is finished, a mark or a workout that is corrected counts in it, by
// the rules of its day. What a finished review says never changes.
export function reviewNow(planner: Planner, review: Review): Review {
  if (review.finished) return review;
  const today = planDay(review.at);
  const previous = addDays(review.id, -7);
  return {
    ...review,
    result: { ...review.result, ...habitResults(planner, review.id, today) },
    before: reviewOf(planner, previous)?.finished
      ? review.before
      : { ...review.before, ...habitResults(planner, previous, today) },
  };
}

// A finished review does not change any more.
export const changeReview = (
  planner: Planner,
  monday: string,
  change: (review: Review) => Partial<Review>,
): Planner => ({
  ...planner,
  reviews: planner.reviews.map((review) =>
    review.id === monday && !review.finished
      ? { ...review, ...change(review) }
      : review,
  ),
});

export const dropReview = (planner: Planner, monday: string): Planner => ({
  ...planner,
  reviews: planner.reviews.filter(
    ({ id, finished }) => id !== monday || finished,
  ),
});

/* What was not done */

// Where a task is, to notice that it has changed since
export function placeOf(task: Task | undefined): string {
  if (!task) return 'gone';
  if (task.done) return 'done';
  if (task.date) return `day ${task.date}`;
  if (task.week) return `week ${task.week}`;
  return task.someday ? 'someday' : 'inbox';
}

export interface ReviewRow {
  was: ReviewTask;
  task: Task | undefined; // as it is now, undefined: deleted
  changed: boolean; // it is not where the review found it
  choice: ReviewChoice | undefined;
  // Why the choice does not hold: the task has changed since, or the day has
  // passed or is not a date
  problem: 'changed' | 'day' | null;
}

// Open tasks of the week. What had left it before is planned already.
export const reviewRows = (
  planner: Planner,
  review: Review,
  today: string,
): ReviewRow[] =>
  review.tasks
    .filter(({ done, moved }) => !done && !moved)
    .map((was) => {
      const task = findTask(planner, was.id);
      const place = placeOf(task);
      const choice = review.choices[was.id];
      return {
        was,
        task,
        changed: place !== (was.date ? `day ${was.date}` : `week ${review.id}`),
        choice,
        problem: !choice
          ? null
          : choice.seen !== place
            ? 'changed'
            : choice.to === 'day' && (!choice.date || choice.date < today)
              ? 'day'
              : null,
      };
    });

// What can be done with a task. One that is done or deleted can only be left so.
export const targetsFor = (
  planner: Planner,
  task: Task | undefined,
): ReviewTarget[] =>
  !task || task.done
    ? ['leave']
    : [
        'next',
        'day',
        'inbox',
        'someday',
        'done',
        ...(repeatOf(planner, task.id) ? (['skip'] as const) : []),
        'leave',
      ];

// null takes the choice back. Tasks that cannot go there keep what they had.
export const chooseFor = (
  planner: Planner,
  monday: string,
  ids: string[],
  to: ReviewTarget | null,
  date?: string,
): Planner =>
  changeReview(planner, monday, ({ choices }) => {
    const chosen = new Map(Object.entries(choices));
    for (const id of ids) {
      const task = findTask(planner, id);
      if (to === null) chosen.delete(id);
      else if (targetsFor(planner, task).includes(to))
        chosen.set(id, {
          to,
          seen: placeOf(task),
          ...(to === 'day' && date && isDay(date) && { date }),
        });
    }
    return { choices: Object.fromEntries(chosen) };
  });

/* What to do next week */

// A task of the reviewed week is moved by its choice, anything else by a plan.
// Without `date` a task that is in the next week already stays where it is.
export function planNext(
  planner: Planner,
  monday: string,
  { id, link, date }: ReviewPlan,
): Planner {
  const review = reviewOf(planner, monday);
  const task = findTask(planner, id);
  const isRow = review?.tasks.some(
    (was) => was.id === id && !was.done && !was.moved,
  );
  if (isRow && task && !task.done)
    return date
      ? chooseFor(planner, monday, [id], 'day', date)
      : chooseFor(planner, monday, [id], 'next');
  return changeReview(planner, monday, ({ plans }) => {
    const known = plans.find((plan) => plan.id === id);
    return {
      plans: upsert(plans, {
        ...known,
        id,
        ...(link && { link }),
        ...(date !== undefined && { date }),
      }),
    };
  });
}

// Takes a plan back, and its place in the top three
export const unplanNext = (planner: Planner, monday: string, id: string) =>
  changeReview(planner, monday, ({ plans, top }) => ({
    plans: plans.filter((plan) => plan.id !== id),
    top: top?.filter((other) => other !== id),
  }));

/* Carrying it out */

const withoutDay = (week: string): Place => ({ date: null, week, time: null });

function applyChoice(
  planner: Planner,
  id: string,
  { to, date }: ReviewChoice,
  next: string,
): Planner {
  const task = findTask(planner, id);
  // Another choice may have closed it: two tasks can stand for one step.
  if (!task || task.done) return planner;
  switch (to) {
    case 'next':
      return placeTask(planner, id, withoutDay(next));
    case 'day':
      return date ? placeTask(planner, id, { date, time: null }) : planner;
    case 'inbox':
      return placeTask(planner, id, { date: null, time: null });
    case 'someday':
      return placeTask(planner, id, { date: null, time: null, someday: true });
    case 'done':
      return toggleTask(planner, id);
    case 'skip':
      return removeTask(planner, id);
    case 'leave':
      return planner;
  }
}

const taskOfPlan = (planner: Planner, { id, link }: ReviewPlan) =>
  link ? taskOfStep(planner, link) : findTask(planner, id);

function applyPlan(
  planner: Planner,
  plan: ReviewPlan,
  next: string,
  today: string,
): Planner {
  const { id, link, date } = plan;
  const fits = date && date >= today && mondayOf(date) === next;
  const place: Place = fits ? { date, time: null } : withoutDay(next);
  const task = taskOfPlan(planner, plan);
  if (!task) {
    const item = link && stepItem(planner, link);
    return item
      ? planItem(planner, item, place, { id, created: today })
      : planner;
  }
  const isThere =
    weekOfTask(task) === next &&
    (date === undefined || task.date === place.date);
  return task.done || isThere ? planner : placeTask(planner, task.id, place);
}

// The plan as it will be after the review. Choices that do not hold are left out.
export function applyReview(
  planner: Planner,
  review: Review,
  today: string,
): Planner {
  const next = nextWeek(review.id, today);
  let after = planner;
  for (const { was, choice, problem } of reviewRows(planner, review, today))
    if (choice && !problem) after = applyChoice(after, was.id, choice, next);
  for (const plan of review.plans) after = applyPlan(after, plan, next, today);
  for (const { goal, milestone } of openMilestones(after)) {
    const date = review.milestones[milestone.id];
    if (date && date !== milestone.date)
      after = saveMilestone(after, goal.id, { ...milestone, date });
  }
  if (!review.top) return after;
  // A step may have got its task on another device meanwhile.
  const ids = review.top.map((id) => {
    const plan = review.plans.find((other) => other.id === id);
    return (plan && taskOfPlan(after, plan)?.id) ?? id;
  });
  const top = [...new Set(ids)].filter((id) => {
    const task = findTask(after, id);
    return task && weekOfTask(task) === next;
  });
  return {
    ...after,
    priorities: { ...after.priorities, [next]: top.slice(0, MAX_PRIORITIES) },
  };
}

const itemOf = ({ title, date }: Task): ReviewItem => ({
  title,
  ...(date && { date }),
});

// What the review does, found by comparing the plan with what it becomes
export function reviewOutcome(
  planner: Planner,
  review: Review,
  today: string,
): ReviewOutcome {
  const next = nextWeek(review.id, today);
  const after = applyReview(planner, review, today);
  const outcome: ReviewOutcome = {
    moved: [],
    added: [],
    inbox: [],
    someday: [],
    done: [],
    closed: [],
    skipped: [],
    left: [],
    pinned: [],
    milestones: [],
  };
  for (const { task, choice, problem } of reviewRows(planner, review, today)) {
    if (!task || problem) continue;
    const item = { title: task.title };
    if (task.done) outcome.closed.push(item);
    else if (!choice || choice.to === 'leave') outcome.left.push(item);
    else if (choice.to === 'next') outcome.moved.push(item);
    else if (choice.to === 'day')
      outcome.moved.push({ ...item, date: choice.date });
    else if (choice.to === 'skip') outcome.skipped.push(item);
    else outcome[choice.to].push(item);
  }
  for (const plan of review.plans) {
    const task = taskOfPlan(after, plan);
    const was = taskOfPlan(planner, plan);
    if (!task || task.done) continue;
    if (!was) outcome.added.push(itemOf(task));
    else if (placeOf(was) !== placeOf(task)) outcome.moved.push(itemOf(task));
  }
  const pinned = new Set(prioritiesOf(planner, next).map(({ id }) => id));
  for (const task of prioritiesOf(after, next))
    if (!pinned.has(task.id)) outcome.pinned.push({ title: task.title });
  for (const { milestone } of openMilestones(planner)) {
    const date = review.milestones[milestone.id];
    if (date && date !== milestone.date)
      outcome.milestones.push({ title: milestone.title, date });
  }
  return outcome;
}

// Carries the review out once. It does nothing if the review is finished already
// or if a choice has to be made again.
export function finishReview(
  planner: Planner,
  monday: string,
  at: number,
): Planner {
  const review = reviewOf(planner, monday);
  const today = planDay(at);
  if (
    !review ||
    review.finished ||
    reviewRows(planner, review, today).some(({ problem }) => problem)
  )
    return planner;
  const outcome = reviewOutcome(planner, review, today);
  const next = nextWeek(monday, today);
  const { result, before } = reviewNow(planner, review);
  return changeReview(applyReview(planner, review, today), monday, () => ({
    result,
    before,
    finished: { at, next, outcome },
  }));
}

/* Warnings */

// An occurrence of the same repeating task where this one is going
export function repeatTwin(
  planner: Planner,
  after: Planner,
  id: string,
): Task | undefined {
  const repeat = repeatOf(planner, id);
  const was = findTask(planner, id);
  const task = findTask(after, id);
  if (!repeat || !was || !task || placeOf(was) === placeOf(task))
    return undefined;
  const week = weekOfTask(task);
  if (!week || task.done) return undefined;
  // Inside its own week the others are there anyway, only the same day matters.
  const there =
    task.date && week === weekOfTask(was)
      ? tasksOn(after, task.date)
      : tasksInWeek(after, week);
  return there.find(
    (other) =>
      other.id !== id &&
      !other.done &&
      repeatOf(after, other.id)?.id === repeat.id,
  );
}

export interface Load {
  count: number;
  minutes: number; // an hour for a task that is not estimated
}

export const loadOf = (tasks: Task[]): Load => {
  const open = tasks.filter(({ done }) => !done);
  return {
    count: open.length,
    minutes: open.reduce((sum, task) => sum + minutesOf(task), 0),
  };
};

// Days of the next week and other chosen days that hold more than `limit` minutes
export function fullDays(
  after: Planner,
  review: Review,
  today: string,
  limit: number,
): (Load & { day: string })[] {
  const chosen = Object.values(review.choices).flatMap(({ to, date }) =>
    to === 'day' && date && date >= today ? date : [],
  );
  return [...new Set([...weekOf(nextWeek(review.id, today)), ...chosen])]
    .sort()
    .map((day) => ({ day, ...loadOf(tasksOn(after, day)) }))
    .filter(({ minutes }) => minutes > limit);
}

/* Goals */

export interface GoalWeek {
  steps: GoalPart[]; // done in the week
  tasks: number; // done in the week
  records: number;
  counted: number; // times or minutes, for a goal that counts them
}

// What has moved the goal in the reviewed week
export function goalWeek(
  planner: Planner,
  goal: Goal,
  review: Review,
): GoalWeek {
  const days = weekOf(review.id);
  const { progress } = goal;
  const [from = review.id, to = review.id] = [days[0], days[6]];
  const isTimed =
    progress?.kind === 'frequency' || progress?.kind === 'duration';
  return {
    steps: goalParts(planner, goal).filter(
      ({ key, done }) => done && review.steps.includes(key),
    ),
    tasks: goalTasksInWeek(planner, goal, review.id).filter(({ done }) => done)
      .length,
    records: (goal.records ?? []).filter(({ date }) => days.includes(date))
      .length,
    counted: isTimed
      ? countGoal(planner, {
          ...goal,
          progress: {
            ...progress,
            from: progress.from > from ? progress.from : from,
            to: progress.to && progress.to < to ? progress.to : to,
          },
        }).done
      : 0,
  };
}

export const isIdle = ({ steps, tasks, records, counted }: GoalWeek) =>
  steps.length + tasks + records + counted === 0;
