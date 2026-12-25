// The way of counting while it is being chosen: a number not typed yet is NaN
import type { Goal, GoalProgress, Planner } from '@/entities/planner/index.ts';
import { isDay } from '@/shared/lib/index.ts';

export function newProgress(
  kind: GoalProgress['kind'],
  today: string,
  due: string | undefined,
): GoalProgress {
  const period = { from: today, to: due && due >= today ? due : null };
  switch (kind) {
    case 'numeric':
      return { kind, target: NaN, unit: '' };
    case 'frequency':
      return {
        kind,
        source: 'workouts',
        count: 'events',
        target: NaN,
        ...period,
      };
    case 'duration':
      return { kind, source: 'linked', minutes: NaN, ...period };
    case 'value':
      return { kind, source: 'records', start: NaN, target: NaN, unit: '' };
    default:
      return { kind };
  }
}

const isPeriod = ({ from, to }: { from: string; to: string | null }) =>
  isDay(from) && (to === null || (isDay(to) && to >= from));

export function isProgressReady(
  progress: GoalProgress | undefined,
  planner: Planner,
): boolean {
  switch (progress?.kind) {
    case 'numeric':
      return progress.target > 0;
    case 'frequency':
      return (
        progress.target > 0 &&
        isPeriod(progress) &&
        (progress.source !== 'habit' ||
          planner.habits.some(({ id }) => id === progress.habit))
      );
    case 'duration':
      return progress.minutes > 0 && isPeriod(progress);
    case 'value':
      return (
        Number.isFinite(progress.start) && Number.isFinite(progress.target)
      );
    default:
      return true;
  }
}

// The goal without links to what is gone, and with its year by the target date
export function tidied(goal: Goal, planner: Planner): Goal {
  const skills = planner.trees.flatMap((tree) => tree.skills);
  const { progress, due } = goal;
  const isIn = (list: { id: string }[]) => (id: string) =>
    list.some((item) => item.id === id);
  return {
    ...goal,
    title: goal.title.trim(),
    why: goal.why.trim(),
    year: due ? Number(due.slice(0, 4)) : goal.year,
    skills: goal.skills?.filter(isIn(skills)),
    projects: goal.projects?.filter(isIn(planner.projects)),
    progress:
      progress?.kind === 'checklist'
        ? undefined
        : progress && 'unit' in progress
          ? { ...progress, unit: progress.unit.trim() }
          : progress,
  };
}
