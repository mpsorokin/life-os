// How goals move: by periods, by months and how long the rest may take
import {
  countGoal,
  currentValue,
  eventsOf,
  goalEntries,
  goalTasks,
  isGoalActive,
  lastingChanges,
  ownParts,
  progressOf,
  skillParts,
  entryMinutes,
  type Goal,
  type GoalPart,
  type GoalProgress,
  type PlanChange,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  addDays,
  daysBetween,
  monthStart,
  planDay,
} from '@/shared/lib/index.ts';
import type { Filter } from './areas.ts';
import { coverage } from './facts.ts';
import { isIn, type Range } from './period.ts';

// Something that moved a goal, in the units it is counted in
export interface Advance {
  day: string;
  amount: number;
  title?: string; // of the step
}

// Steps do not know when they were done, only the history does.
export const needsHistory = ({ kind }: GoalProgress) =>
  kind === 'checklist' || kind === 'roadmap';

function stepAdvances(parts: GoalPart[], changes: PlanChange[]): Advance[] {
  const days = new Map<string, string>();
  for (const { day, events } of lastingChanges(changes))
    for (const event of events)
      if (event.kind === 'step') {
        const key = `${event.owner}/${event.step}`;
        if (event.done) days.set(key, day);
        else days.delete(key);
      }
  return parts.flatMap(({ key, done, text }) => {
    const day = done ? days.get(key) : undefined;
    return day ? [{ day, amount: 1, title: text }] : [];
  });
}

const isWithin =
  ({ from, to }: { from: string; to: string | null }) =>
  (day: string) =>
    day >= from && (to === null || day <= to);

export function advancesOf(
  planner: Planner,
  goal: Goal,
  changes: PlanChange[],
): Advance[] {
  const progress = progressOf(goal);
  switch (progress.kind) {
    case 'checklist':
      return stepAdvances(
        ownParts(goal).filter(({ optional }) => !optional),
        changes,
      );
    case 'roadmap':
      return stepAdvances(skillParts(planner, goal), changes);
    case 'numeric':
      return (goal.records ?? []).map(({ date, value }) => ({
        day: date,
        amount: value,
      }));
    case 'frequency': {
      const events = eventsOf(planner, progress);
      return progress.count === 'days'
        ? [...new Set(events.map(([day]) => day))].map((day) => ({
            day,
            amount: 1,
          }))
        : events.map(([day, amount]) => ({ day, amount }));
    }
    case 'duration':
      return (
        progress.source === 'focus'
          ? planner.focus.map(({ date, minutes }) => ({
              day: date,
              amount: minutes,
            }))
          : goalEntries(planner, goal).map((entry) => ({
              day: entry.date,
              amount: entryMinutes(entry),
            }))
      ).filter(({ day }) => isWithin(progress)(day));
    case 'value': {
      const { start, target, source } = progress;
      const values =
        source === 'weight'
          ? Object.entries(planner.weights)
          : (goal.records ?? []).map(({ date, value }): [string, number] => [
              date,
              value,
            ]);
      let before = start;
      return values
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([day, value]) => {
          const amount = (value - before) * (target < start ? -1 : 1);
          before = value;
          return { day, amount };
        });
    }
    case 'milestone':
      return [];
  }
}

export const sumOf = (advances: Advance[], range: Range) =>
  advances
    .filter(({ day }) => isIn(range, day))
    .reduce((sum, { amount }) => sum + amount, 0);

const leftOf = (planner: Planner, goal: Goal): number => {
  const progress = progressOf(goal);
  const { done, total } = countGoal(planner, goal);
  if (progress.kind !== 'value') return Math.max(0, total - done);
  const now = currentValue(planner, goal, progress.source) ?? progress.start;
  const sign = progress.target < progress.start ? -1 : 1;
  return Math.max(0, (progress.target - now) * sign);
};

const PACE_DAYS = 56;
const FEWEST_DAYS = 14;
const FEWEST_RECORDS = 3;
const FARTHEST = 3650;
const IDLE_DAYS = 14;

export interface Forecast {
  date: string;
  pace: number; // a week
  weeks: number; // it was worked out over
}

// null: too few records or they do not lead to the target
export function forecastOf(
  planner: Planner,
  goal: Goal,
  changes: PlanChange[],
  since: string | null,
  today: string,
): Forecast | null {
  const progress = progressOf(goal);
  const starts = [
    addDays(today, 1 - PACE_DAYS),
    ...(needsHistory(progress) ? [since ?? today] : []),
    ...('from' in progress ? [progress.from] : []),
  ];
  const from = starts.reduce((a, b) => (a > b ? a : b));
  const days = daysBetween(from, today) + 1;
  const range = { from, to: today };
  const advances = advancesOf(planner, goal, changes);
  const recent = advances.filter(({ day }) => isIn(range, day));
  const pace = (sumOf(recent, range) / days) * 7;
  const left = leftOf(planner, goal);
  if (
    days < FEWEST_DAYS ||
    recent.length < FEWEST_RECORDS ||
    pace <= 0 ||
    left === 0
  )
    return null;
  const ahead = Math.ceil((left / pace) * 7);
  return ahead > FARTHEST
    ? null
    : { date: addDays(today, ahead), pace, weeks: days / 7 };
}

export interface MonthAdvance {
  month: string; // its first day
  amount: number | null; // null: the history had not begun
}

export interface GoalReport {
  goal: Goal;
  left: number;
  now: number | null; // null: not known
  before: number | null;
  advances: Advance[]; // of the period
  months: MonthAdvance[];
  // Nothing has moved it for two weeks, 'unknown': the history is too short to say
  idle: boolean | 'unknown';
  nearest: { day: string; what: string } | null;
  forecast: Forecast | null;
}

export function goalReports(
  planner: Planner,
  changes: PlanChange[],
  since: string | null,
  times: Map<string, number>,
  range: Range & { before: Range },
  filter: Filter,
  today: string,
): GoalReport[] {
  return planner.goals
    .filter(
      (goal) =>
        isGoalActive(goal) &&
        (!filter.project || goal.projects?.includes(filter.project)),
    )
    .map((goal) => {
      const byHistory = needsHistory(progressOf(goal));
      const advances = advancesOf(planner, goal, changes);
      const amount = (part: Range) =>
        byHistory && (since === null || since > part.to)
          ? null
          : sumOf(advances, part);
      const lately = { from: addDays(today, 1 - IDLE_DAYS), to: today };
      const moved =
        advances.some(({ day }) => isIn(lately, day)) ||
        goalTasks(planner, goal).some((task) => {
          const at = task.done ? times.get(task.id) : undefined;
          return at !== undefined && isIn(lately, planDay(at));
        });
      const dates = [
        ...(goal.milestones ?? [])
          .filter(({ completed }) => !completed)
          .map(({ date, title }) => ({ day: date, what: title })),
        ...(goal.due ? [{ day: goal.due, what: 'Target date' }] : []),
      ].sort((a, b) => a.day.localeCompare(b.day));
      return {
        goal,
        left: leftOf(planner, goal),
        now: amount(range),
        // A part of it would make the difference look like growth.
        before:
          byHistory && coverage(since, range.before) !== 'all'
            ? null
            : amount(range.before),
        advances: advances
          .filter(({ day }) => isIn(range, day))
          .sort((a, b) => b.day.localeCompare(a.day)),
        months: [-5, -4, -3, -2, -1, 0].map((offset) => {
          const month = monthStart(today, offset);
          return {
            month,
            amount: amount({
              from: month,
              to: addDays(monthStart(month, 1), -1),
            }),
          };
        }),
        idle: moved
          ? false
          : since !== null && since <= lately.from
            ? true
            : 'unknown',
        nearest: dates[0] ?? null,
        forecast: forecastOf(planner, goal, changes, since, today),
      };
    });
}
