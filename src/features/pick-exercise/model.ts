// An exercise and its sets in words, in the units of the profile
import { loadLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  doneSets,
  MUSCLES,
  type FoundExercise,
  type WorkoutItem,
  type WorkoutSet,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';

// “8 × 42.5 kg”, or “10” without a weight
export const setLabel = ({ reps, loadKg }: WorkoutSet, units: WeightUnit) =>
  loadKg === null
    ? String(reps ?? '–')
    : `${reps ?? '–'} × ${loadLabel(loadKg, units)}`;

// “5 × 74 kg, 4 × 74 kg, weight not clear”
export const setsLabel = (
  item: WorkoutItem,
  units: WeightUnit,
  between = ', ',
) =>
  doneSets(item)
    .map((set) => setLabel(set, units))
    .join(between) + (item.loadUnclear ? ', weight not clear' : '');

// “Chest, barbell. Last on 21 December 2026”
export const aboutExercise = ({ exercise, last }: FoundExercise) =>
  [
    [
      exercise.archived && 'Archived',
      exercise.muscle && MUSCLES[exercise.muscle],
      exercise.equipment,
    ]
      .filter(Boolean)
      .join(', '),
    last ? `Last on ${fullDate(last)}` : 'Not done yet',
  ]
    .filter(Boolean)
    .join('. ');
