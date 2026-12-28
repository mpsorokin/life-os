// Progress of a goal in words, with the numbers it is worked out from
import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  countGoal,
  eventsOf,
  hoursOf,
  progressOf,
  type Goal,
  type GoalProgress,
  type MilestoneStatus,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, dayAndMonth, fullDate } from '@/shared/lib/index.ts';

export const KINDS: Record<
  GoalProgress['kind'],
  { name: string; about: string }
> = {
  checklist: {
    name: 'Checklist',
    about: 'Steps of the goal that are done, optional ones do not count.',
  },
  roadmap: {
    name: 'Roadmap',
    about: 'Steps of the chosen skills that are done.',
  },
  frequency: {
    name: 'Frequency',
    about: 'How many times or on how many days something was done.',
  },
  duration: {
    name: 'Duration',
    about: 'Tracked time. Only finished entries count.',
  },
  numeric: {
    name: 'Number',
    about: 'What you write down, added up: books, problems, kilometres.',
  },
  value: {
    name: 'Target value',
    about: 'From a starting value to a target one, up or down.',
  },
  milestone: {
    name: 'One result',
    about: 'It is either there or not: a release, a certificate.',
  },
};

export const STATUS: Record<MilestoneStatus, string> = {
  overdue: 'Overdue',
  soon: 'Due soon',
  upcoming: 'Upcoming',
  completed: 'Completed',
};

const NAMES = {
  workouts: ['workout', 'days with a workout'],
  focus: ['focus session', 'days with focus'],
} as const;

export const plain = (value: number) => String(Number(value.toFixed(2)));

export const valueLabel = (
  value: number,
  progress: GoalProgress & { kind: 'value' },
  units: WeightUnit,
) =>
  progress.source === 'weight'
    ? weightLabel(value, units)
    : [plain(value), progress.unit].filter(Boolean).join(' ');

// “21 of 50 steps”, “15 of 100 h”
export function progressLabel(
  planner: Planner,
  goal: Goal,
  units: WeightUnit,
): string {
  const progress = progressOf(goal);
  const { done, total, problem } = countGoal(planner, goal);
  switch (progress.kind) {
    case 'checklist':
      return problem ? 'No steps yet' : `${done} of ${counted(total, 'step')}`;
    case 'roadmap':
      return problem
        ? 'No skills chosen yet'
        : `${done} of ${counted(total, 'step')} in the roadmaps`;
    case 'numeric':
      return [`${plain(done)} of ${plain(total)}`, progress.unit]
        .filter(Boolean)
        .join(' ');
    case 'frequency': {
      const { source, count, habit } = progress;
      if (source === 'habit') {
        const name =
          planner.habits.find(({ id }) => id === habit)?.name ??
          'a deleted habit';
        const what = count === 'days' ? 'days' : 'times';
        return `${plain(done)} of ${total} ${what}: ${name}`;
      }
      const [one, days] = NAMES[source];
      return `${done} of ${count === 'days' ? `${total} ${days}` : counted(total, one)}`;
    }
    case 'duration':
      return `${hoursOf(done)} of ${hoursOf(total)} h${progress.source === 'focus' ? ' of focus' : ''}`;
    case 'value':
      return `Now ${valueLabel(done, progress, units)}, from ${valueLabel(progress.start, progress, units)} to ${valueLabel(total, progress, units)}`;
    case 'milestone':
      return goal.completed ? 'Confirmed' : 'Not confirmed yet';
  }
}

// Both ways to count what happened several times a day, null: they come to the same
export function countsLabel(
  planner: Planner,
  progress: GoalProgress,
): string | null {
  if (progress.kind !== 'frequency') return null;
  const times = eventsOf(planner, { ...progress, count: 'events' }).reduce(
    (sum, [, n]) => sum + n,
    0,
  );
  const days = new Set(
    eventsOf(planner, { ...progress, count: 'days' }).map(([day]) => day),
  ).size;
  return times === days
    ? null
    : `Every time makes ${plain(times)}, different days make ${days}.`;
}

// The period that is counted
export function periodLabel(progress: GoalProgress): string | null {
  if (progress.kind !== 'frequency' && progress.kind !== 'duration')
    return null;
  const { from, to } = progress;
  return to
    ? `Counted from ${dayAndMonth(from)} to ${fullDate(to)}`
    : `Counted from ${fullDate(from)}`;
}
