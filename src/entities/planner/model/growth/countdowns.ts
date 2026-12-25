// Events to count the days to, and how ready the goal behind an event is
import { addDays, daysBetween, upsert, weekdayOf } from '@/shared/lib/index.ts';
import { isOccurrence } from '../tasks/repeats.ts';
import { countedParts } from './goalParts.ts';
import { milestoneParts, openMilestones } from './milestones.ts';
import type { Countdown, Planner } from '../types.ts';

const byDate = (a: Countdown, b: Countdown) =>
  a.date.localeCompare(b.date) ||
  (a.time ?? '99').localeCompare(b.time ?? '99');

// The nearest first. One that has passed stays until it is completed or moved.
export const openCountdowns = (planner: Planner) =>
  planner.countdowns.filter((countdown) => !countdown.done).sort(byDate);

// `milestone`: it comes from a goal and is changed there.
export type ComingEvent = Countdown & { milestone?: true };

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

// Countdowns and milestones together
export const openEvents = (planner: Planner): ComingEvent[] =>
  [
    ...openCountdowns(planner),
    ...openMilestones(planner).map(({ goal, milestone }) => ({
      id: milestone.id,
      title: milestone.title,
      date: milestone.date,
      time: null,
      link: { kind: 'goal' as const, id: goal.id },
      days: EVERY_DAY,
      milestone: true as const,
    })),
  ].sort(byDate);

// The one for Today: the pinned one, or else the nearest
export function shownCountdown(planner: Planner): ComingEvent | null {
  const open = openEvents(planner);
  return open.find((countdown) => countdown.pinned) ?? open[0] ?? null;
}

// One pinned at a time: a new one takes the mark from the old one.
export const saveCountdown = (
  planner: Planner,
  countdown: Countdown,
): Planner => ({
  ...planner,
  countdowns: upsert(planner.countdowns, countdown).map((other) =>
    countdown.pinned && other.pinned && other.id !== countdown.id
      ? { ...other, pinned: false }
      : other,
  ),
});

export const removeCountdown = (planner: Planner, id: string): Planner => ({
  ...planner,
  countdowns: planner.countdowns.filter((countdown) => countdown.id !== id),
});

export const finishCountdown = (planner: Planner, id: string): Planner => ({
  ...planner,
  countdowns: planner.countdowns.map((countdown) =>
    countdown.id === id
      ? { ...countdown, done: true, pinned: false }
      : countdown,
  ),
});

export interface Readiness {
  title: string;
  kind: 'goal' | 'project' | 'tree';
  id: string;
  done: number;
  total: number;
  left: number;
  days: number; // days to prepare on, from today to the day before the event
  perDay: number | null; // how many a day, null: there is nothing left or no days
}

function partsOf(
  planner: Planner,
  { kind, id }: Countdown['link'] & {},
  event: string,
) {
  if (kind === 'goal') {
    const goal = planner.goals.find((other) => other.id === id);
    if (!goal) return undefined;
    // A milestone may need only some of the steps.
    const milestone = goal.milestones?.find((other) => other.id === event);
    const own = milestone ? milestoneParts(planner, goal, milestone) : [];
    return {
      title: goal.title,
      parts: own.length > 0 ? own : countedParts(planner, goal),
    };
  }
  if (kind === 'tree') {
    const tree = planner.trees.find((other) => other.id === id);
    return (
      tree && {
        title: tree.name,
        parts: tree.skills.flatMap((skill) => skill.steps),
      }
    );
  }
  // Repeating tasks never end, so they say nothing about being ready. A stored
  // occurrence would count and the coming ones would not.
  const project = planner.projects.find((other) => other.id === id);
  return (
    project && {
      title: project.name,
      parts: planner.tasks.filter(
        (task) => task.project === id && !isOccurrence(task),
      ),
    }
  );
}

// Null without a link, or if what it led to is gone
export function readinessOf(
  planner: Planner,
  { id, link, date, days }: Countdown,
  today: string,
): Readiness | null {
  const found = link && partsOf(planner, link, id);
  if (!found) return null;
  const total = found.parts.length;
  const done = found.parts.filter((part) => part.done).length;
  const left = total - done;
  const available = Array.from(
    { length: Math.max(0, daysBetween(today, date)) },
    (_, i) => addDays(today, i),
  ).filter((day) => days.includes(weekdayOf(day))).length;
  return {
    ...link,
    title: found.title,
    done,
    total,
    left,
    days: available,
    perDay: left > 0 && available > 0 ? Math.ceil(left / available) : null,
  };
}
