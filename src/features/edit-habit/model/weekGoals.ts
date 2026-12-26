import type { HabitWeek } from '@/entities/planner/index.ts';

export type Goals = Record<string, number>; // by the Monday

// What is agreed if nothing else is chosen: as many days as the week has
export const agreedGoals = (weeks: HabitWeek[], chosen: Goals): Goals =>
  Object.fromEntries(
    weeks.map(({ monday, offer, usual }) => [
      monday,
      chosen[monday] ?? offer ?? usual,
    ]),
  );
