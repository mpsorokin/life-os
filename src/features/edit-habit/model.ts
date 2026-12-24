import type { Habit } from '@/entities/planner/index.ts';
import { memoryValue } from '@/shared/lib/index.ts';

export type HabitDraft = Omit<Habit, 'id'> & { id?: string };

export const HABIT_COLORS = [
  ['Терракота', '#b8432b'],
  ['Охра', '#a8701a'],
  ['Зелёный', '#22604f'],
  ['Синий', '#3f7fb5'],
  ['Сиреневый', '#75628f'],
  ['Розовый', '#b0527a'],
] as const;

export const editedHabit = memoryValue<HabitDraft | null>(null);

export const editHabit = (habit: Habit) => editedHabit.set(habit);

// `count` — сколько привычек уже есть: от этого зависит цвет новой.
export const newHabit = (today: string, count: number) =>
  editedHabit.set({
    name: '',
    color: HABIT_COLORS[count % HABIT_COLORS.length]?.[1] ?? '#b8432b',
    days: [1, 2, 3, 4, 5, 6, 7],
    target: 1,
    unit: null,
    since: today,
  });
