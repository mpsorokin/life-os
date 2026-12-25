// Events to count the days to, and how ready the goal behind an event is
import { addDays, daysBetween, upsert, weekdayOf } from '@/shared/lib/index.ts';
import { isOccurrence } from '../tasks/repeats.ts';
import type { Countdown, Planner } from '../types.ts';

const byDate = (a: Countdown, b: Countdown) =>
  a.date.localeCompare(b.date) ||
  (a.time ?? '99').localeCompare(b.time ?? '99');

// The nearest first. One that has passed stays until it is completed or moved.
export const openCountdowns = (planner: Planner) =>
  planner.countdowns.filter((countdown) => !countdown.done).sort(byDate);

// The one for Today: the pinned one, or else the nearest
export function shownCountdown(planner: Planner): Countdown | null {
  const open = openCountdowns(planner);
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

function partsOf(planner: Planner, { kind, id }: Countdown['link'] & {}) {
  if (kind === 'goal') {
    const goal = planner.goals.find((other) => other.id === id);
    return goal && { title: goal.title, parts: goal.steps };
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
  { link, date, days }: Countdown,
  today: string,
): Readiness | null {
  const found = link && partsOf(planner, link);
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
