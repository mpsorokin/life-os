// An exercise and its sets in words, in the units of the profile
import { loadLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  doneSets,
  MUSCLES,
  type FoundExercise,
  type GymMetric,
  type GymResult,
  type WorkoutItem,
  type SetTarget,
} from '@/entities/planner/index.ts';
import { counted, fullDate } from '@/shared/lib/index.ts';

// “8 × 42.5 kg”, or “10” without a weight
export const setLabel = ({ reps, loadKg }: SetTarget, units: WeightUnit) =>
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

// “10 reps”, “45 kg”
export const gymValueLabel = (
  metric: GymMetric,
  value: number,
  units: WeightUnit,
) => (metric === 'reps' ? counted(value, 'rep') : loadLabel(value, units));

// Where a result comes from, without the number itself: “Set 2, 8 reps”
export function resultNote(
  metric: GymMetric,
  { sets }: GymResult,
  units: WeightUnit,
): string {
  const [set] = sets;
  if (metric === 'volume' || !set) return `In ${counted(sets.length, 'set')}`;
  const { number, reps, loadKg } = set;
  if (metric === 'load') return `Set ${number}, ${counted(reps, 'rep')}`;
  return `Set ${number}${loadKg === null ? '' : `, ${loadLabel(loadKg, units)}`}`;
}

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
