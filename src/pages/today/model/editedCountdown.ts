import type { Countdown } from '@/entities/planner/index.ts';
import { addDays, memoryValue } from '@/shared/lib/index.ts';

// A countdown without an id is not saved yet.
export type CountdownDraft = Omit<Countdown, 'id'> & { id?: string };

export const editedCountdown = memoryValue<CountdownDraft | null>(null);

export const editCountdown = (draft: CountdownDraft) =>
  editedCountdown.set(draft);

export const newCountdown = (today: string) =>
  editedCountdown.set({
    title: '',
    date: addDays(today, 7),
    time: null,
    days: [1, 2, 3, 4, 5, 6, 7],
  });
