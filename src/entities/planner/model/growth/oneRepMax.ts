// How much could be lifted once, worked out from a set. It is a guess of a formula, so it
// is never stored and is no result.

const MOST_REPS = 10; // the formulas drift apart with more

export interface MaxEstimate {
  epley: number; // kg
  brzycki: number;
}

// Null: nothing to count from. One rep is the answer itself.
export function estimateMax(
  loadKg: number | null,
  reps: number | null,
): MaxEstimate | null {
  if (loadKg === null || !(loadKg > 0) || !Number.isFinite(loadKg)) return null;
  if (reps === null || !Number.isInteger(reps)) return null;
  if (reps < 1 || reps > MOST_REPS) return null;
  if (reps === 1) return { epley: loadKg, brzycki: loadKg };
  return {
    epley: loadKg * (1 + reps / 30),
    brzycki: loadKg * (36 / (37 - reps)),
  };
}

// Whole reps from 1 to 10, null is anything else.
export function parseFewReps(text: string): number | null {
  const reps = Number(text.trim());
  return /^\d{1,2}$/.test(text.trim()) && reps >= 1 && reps <= MOST_REPS
    ? reps
    : null;
}
