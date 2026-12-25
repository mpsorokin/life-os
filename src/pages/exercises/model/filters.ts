// The filters of the catalogue as its address keeps them: Back returns to the same
// rows.
import {
  findExercises,
  MUSCLE_IDS,
  type Muscle,
  type Planner,
} from '@/entities/planner/index.ts';

export interface Filters {
  name: string;
  muscle: Muscle | '';
}

export const readFilters = (params: URLSearchParams): Filters => ({
  name: params.get('name') ?? '',
  muscle: MUSCLE_IDS.find((id) => id === params.get('muscle')) ?? '',
});

// What is offered, and what is archived apart from it. `isKnown`: an exercise with
// exactly this name is there already, whatever its group.
export function listOf(planner: Planner, { name, muscle }: Filters) {
  const all = findExercises(planner, name);
  const found = all.filter(
    ({ exercise }) => !muscle || exercise.muscle === muscle,
  );
  return {
    active: found.filter(({ exercise }) => !exercise.archived),
    archived: found.filter(({ exercise }) => exercise.archived),
    isKnown: all.some(({ isExact }) => isExact),
  };
}
