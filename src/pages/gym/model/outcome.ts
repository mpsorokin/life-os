// What a workout has brought, for the moment it is finished. Nothing of it is stored:
// a corrected or deleted workout would make it untrue.
import {
  performedSets,
  resultsOf,
  setsByExercise,
  type GymMetric,
  type GymResult,
  type Planner,
} from '@/entities/planner/index.ts';

export interface Outcome {
  exerciseId: string;
  metric: GymMetric;
  result: GymResult;
}

// The exercises that were better than ever, by the weight or else by the reps, or as
// good as ever in what their page compares
export function outcomesOf(planner: Planner, workoutId: string): Outcome[] {
  return [...setsByExercise(performedSets(planner))].flatMap(
    ([exerciseId, sets]) => {
      if (!sets.some((set) => set.workoutId === workoutId)) return [];
      const hasLoad = sets.some(
        ({ loadKg, isUnclear }) => !isUnclear && loadKg,
      );
      const usual = hasLoad ? 'load' : 'reps';
      const found = (['load', 'reps'] as const).flatMap((metric) => {
        const result = resultsOf(sets, metric).find(
          (one) => one.workoutId === workoutId,
        );
        return result ? [{ exerciseId, metric, result }] : [];
      });
      const outcome =
        found.find(({ result }) => result.mark === 'record') ??
        found.find(
          ({ metric, result }) => metric === usual && result.mark === 'repeat',
        );
      return outcome ? [outcome] : [];
    },
  );
}

const doneSteps = (planner: Planner) =>
  planner.trees.flatMap(({ skills }) =>
    skills.flatMap(({ id, name, steps }) =>
      steps
        .filter(({ done }) => done)
        .map((step) => ({
          key: `${id}/${step.id}`,
          name: `${name}: ${step.text}`,
        })),
    ),
  );

// The steps of skills that finishing has closed
export function closedSteps(before: Planner, after: Planner): string[] {
  const known = new Set(doneSteps(before).map(({ key }) => key));
  return doneSteps(after)
    .filter(({ key }) => !known.has(key))
    .map(({ name }) => name);
}
