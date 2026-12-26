// Habits in words
import {
  percentOf,
  type HabitPeriod,
  type HabitRule,
  type HabitSource,
  type HabitWeek,
} from '@/entities/planner/index.ts';
import { addDays, counted, WEEKDAY_LABELS } from '@/shared/lib/index.ts';

export const SOURCES: Record<
  HabitSource,
  { name: string; once: string; from: string }
> = {
  manual: { name: 'By hand', once: 'once', from: 'Manual' },
  gym: {
    name: 'Gym: a finished workout',
    once: 'a finished workout',
    from: 'From Gym',
  },
  weight: {
    name: 'Weight: a measurement',
    once: 'a measurement',
    from: 'From Weight',
  },
  nutrition: {
    name: 'Nutrition: a food entry',
    once: 'food logged',
    from: 'Food logged',
  },
};

const daysWords = ({ days, perWeek }: HabitRule) =>
  perWeek !== undefined
    ? perWeek === 7
      ? 'All 7 days of a week'
      : `Any ${counted(perWeek, 'day')} a week`
    : days.length === 7
      ? 'Every day'
      : days.map((day) => WEEKDAY_LABELS[day - 1]).join(', ');

// “Any 3 days a week, a finished workout”, “Every day, 8 glasses”
export const ruleWords = (rule: HabitRule) =>
  `${daysWords(rule)}, ${
    rule.target > 1
      ? rule.unit
        ? `${rule.target} ${rule.unit}`
        : counted(rule.target, 'time')
      : SOURCES[rule.source].once
  }`;

// “2 of 3 days, 1 to go”. When there is not enough of the week left, it says so.
export function weekWords(week: HabitWeek, today: string): string {
  const { monday, goal, done, left, daysLeft } = week;
  if (goal === null) return 'Not counted this week';
  const isOver = addDays(monday, 6) < today;
  return [
    `${done} of ${counted(goal, 'day')}`,
    left > 0 && !isOver && `${left} to go`,
    left > daysLeft && !isOver && `${counted(daysLeft, 'day')} left`,
  ]
    .filter(Boolean)
    .join(', ');
}

const short = (value: number) => String(Number(value.toFixed(1)));

// What the days of a period came to. Without a whole week there is no percentage.
export function periodWords({ days, fixed, weekly, current }: HabitPeriod) {
  if (days === 0 && fixed.total === 0 && weekly.weeks === 0 && !current)
    return 'No entries';
  return [
    fixed.total > 0 &&
      `${short(fixed.done)} of ${counted(fixed.total, 'planned day')}`,
    weekly.weeks > 0 &&
      `${percentOf(weekly.done / weekly.total)}%: ${weekly.done} of ${counted(weekly.total, 'day')} in ${counted(weekly.weeks, 'full week')}`,
    current && `this week ${current.done} of ${current.goal ?? 0}`,
  ]
    .filter(Boolean)
    .join('; ');
}
