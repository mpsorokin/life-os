import {
  nextColor,
  type Draft,
  type Habit,
  type HabitRule,
} from '@/entities/planner/index.ts';
import { memoryValue } from '@/shared/lib/index.ts';

export type HabitDraft = Draft<Omit<Habit, 'rules'>> & {
  rule: HabitRule; // the last one, or that of a new habit
};

export type HabitDialogs =
  | { kind: 'edit'; draft: HabitDraft }
  | { kind: 'day'; id: string; day: string }
  | { kind: 'pause' | 'archive' | 'link'; id: string };

export const openedDialog = memoryValue<HabitDialogs | null>(null);
export const closeDialog = () => openedDialog.set(null);

export function editHabit({ rules, ...habit }: Habit) {
  const rule = rules.at(-1);
  if (rule) openedDialog.set({ kind: 'edit', draft: { ...habit, rule } });
}

// `count` is how many habits exist already: it picks the new one's colour.
export const newHabit = (today: string, count: number) =>
  openedDialog.set({
    kind: 'edit',
    draft: {
      name: '',
      color: nextColor(count),
      rule: {
        from: today,
        days: [1, 2, 3, 4, 5, 6, 7],
        target: 1,
        unit: null,
        source: 'manual',
      },
    },
  });

// One day of a habit: its mark, the entries behind it and the plan for it
export const openHabitDay = ({ id }: Habit, day: string) =>
  openedDialog.set({ kind: 'day', id, day });

export const askHabit = (kind: 'pause' | 'archive' | 'link', { id }: Habit) =>
  openedDialog.set({ kind, id });
