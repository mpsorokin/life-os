// Totals in words, in the units of the profile
import { loadLabel, type WeightUnit } from '@/entities/account/index.ts';
import { totalsOf, type Workout } from '@/entities/planner/index.ts';
import { counted, pad2 } from '@/shared/lib/index.ts';

// “Volume 610 kg in 2 sets. 10 reps without a weight.” Empty: nothing is done yet.
export function totalsLabel(workout: Workout, units: WeightUnit): string {
  const { volumeKg, weighed, otherReps, unclear } = totalsOf(workout);
  return [
    weighed > 0 &&
      `Volume ${loadLabel(volumeKg, units)} in ${counted(weighed, 'set')}.`,
    otherReps > 0 && `${counted(otherReps, 'rep')} without a weight.`,
    unclear > 0 &&
      `Not counted: ${counted(unclear, 'set')} whose weight is not clear.`,
  ]
    .filter(Boolean)
    .join(' ');
}

// “4:05” or “1:04:05”
export function stopwatchLabel(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return `${hours > 0 ? `${hours}:${pad2(minutes)}` : minutes}:${pad2(seconds % 60)}`;
}

// Reps are whole numbers from 1 to 999, null is anything else.
export function parseReps(text: string): number | null {
  const clean = text.trim();
  return /^\d{1,3}$/.test(clean) ? Number(clean) || null : null;
}
