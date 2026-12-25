// What has moved a goal lately, from the history of changes and its records
import {
  findSkill,
  lastingChanges,
  progressOf,
  type Goal,
  type PlanChange,
  type PlanEvent,
  type Planner,
} from '@/entities/planner/index.ts';
import { dayAndMonth } from '@/shared/lib/index.ts';
import { plain } from './labels.ts';

export interface GoalNews {
  id: string;
  day: string;
  what: string;
  title: string;
}

type News = Pick<GoalNews, 'what' | 'title'>;

function newsOf(planner: Planner, goal: Goal, event: PlanEvent): News | null {
  if (event.kind === 'step') {
    const isOwn = event.of === 'goal' && event.owner === goal.id;
    if (!isOwn && !(event.of === 'skill' && goal.skills?.includes(event.owner)))
      return null;
    const steps = isOwn ? goal.steps : findSkill(planner, event.owner)?.steps;
    const step = steps?.find(({ id }) => id === event.step);
    return step
      ? { what: event.done ? 'Step done' : 'Step reopened', title: step.text }
      : null;
  }
  if (event.kind !== 'moved' && event.kind !== 'reached') return null;
  if (event.goal !== goal.id) return null;
  if (event.milestone === null)
    return {
      what: event.kind === 'reached' && event.done ? 'Completed' : 'Reopened',
      title: goal.title,
    };
  const milestone = goal.milestones?.find(({ id }) => id === event.milestone);
  if (!milestone) return null;
  const what =
    event.kind === 'moved'
      ? `Milestone moved from ${dayAndMonth(event.from)} to ${dayAndMonth(event.to)}`
      : event.done
        ? 'Milestone reached'
        : 'Milestone reopened';
  return { what, title: milestone.title };
}

// Newest first
export function goalHistory(
  planner: Planner,
  goal: Goal,
  changes: PlanChange[],
): GoalNews[] {
  const progress = progressOf(goal);
  const unit = 'unit' in progress ? progress.unit : '';
  const what = progress.kind === 'value' ? 'Measured' : 'Added';
  return [
    ...lastingChanges(changes)
      .reverse()
      .flatMap(({ id, day, events }) =>
        events.flatMap((event, i) => {
          const news = newsOf(planner, goal, event);
          return news ? [{ id: `${id}-${i}`, day, ...news }] : [];
        }),
      ),
    ...[...(goal.records ?? [])].reverse().map(({ id, date, value }) => ({
      id,
      day: date,
      what,
      title: [plain(value), unit].filter(Boolean).join(' '),
    })),
  ].sort((a, b) => b.day.localeCompare(a.day));
}
