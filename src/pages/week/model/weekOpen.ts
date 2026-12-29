import { isRecord, storedValue } from '@/shared/lib/index.ts';

// What is unfolded in the week on a phone. A wide screen shows all of it.
export interface WeekOpen {
  top: boolean; // the top three
  week: boolean; // the tasks for the week
  whole: boolean; // all the days, not the chosen one alone
}

export const weekOpen = storedValue('weekOpen', (raw): WeekOpen => {
  const { top, week, whole } = isRecord(raw) ? raw : {};
  return { top: top === true, week: week === true, whole: whole === true };
});
