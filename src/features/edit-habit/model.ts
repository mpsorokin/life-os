import { COLORS, type Habit } from '@/entities/planner/index.ts';
import { memoryValue } from '@/shared/lib/index.ts';

export type HabitDraft = Omit<Habit, 'id'> & { id?: string };

export const editedHabit = memoryValue<HabitDraft | null>(null);

export const editHabit = (habit: Habit) => editedHabit.set(habit);

// `count` is how many habits exist already: it picks the new one's colour.
export const newHabit = (today: string, count: number) =>
  editedHabit.set({
    name: '',
    color: COLORS[count % COLORS.length]?.[1] ?? '#b8432b',
    days: [1, 2, 3, 4, 5, 6, 7],
    target: 1,
    unit: null,
    since: today,
  });
