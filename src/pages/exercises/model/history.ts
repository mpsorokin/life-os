import {
  performedSets,
  resultsOf,
  workoutTitle,
  type GymMetric,
  type PerformedSet,
  type Planner,
} from '@/entities/planner/index.ts';

// Keep every completed session, even when its weights cannot be compared.
export function exerciseHistory(
  planner: Planner,
  id: string,
  requested?: GymMetric,
) {
  const sets = performedSets(planner).filter((set) => set.exerciseId === id);
  const hasLoad = sets.some(({ loadKg, isUnclear }) => !isUnclear && loadKg);
  const metric = requested ?? (hasLoad ? 'load' : 'reps');
  const results = resultsOf(sets, metric);
  const scores = new Map(results.map((result) => [result.workoutId, result]));
  const groups = new Map<
    string,
    { day: string; sets: PerformedSet[]; reps: number }
  >();
  for (const set of sets) {
    const group = groups.get(set.workoutId) ?? {
      day: set.day,
      sets: [],
      reps: 0,
    };
    group.sets.push(set);
    group.reps += set.reps;
    groups.set(set.workoutId, group);
  }
  const names = new Map(planner.workouts.map((w) => [w.id, workoutTitle(w)]));
  const sessions = [...groups].map(([workoutId, group]) => ({
    workoutId,
    name: names.get(workoutId) ?? 'Workout',
    ...group,
    score: scores.get(workoutId),
  }));
  return {
    sessions,
    metric,
    results,
    showTotals: metric === 'reps' && results.length === 0,
  };
}

export type History = ReturnType<typeof exerciseHistory>;
