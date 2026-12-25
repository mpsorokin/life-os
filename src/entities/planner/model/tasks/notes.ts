// One short note a day
import type { Planner } from '../types.ts';

export const MAX_NOTE = 500;

// An empty note is removed.
export function setNote(planner: Planner, day: string, text: string): Planner {
  const { [day]: old = '', ...others } = planner.notes;
  if (text === old) return planner;
  return {
    ...planner,
    notes: text.trim() ? { ...others, [day]: text } : others,
  };
}
