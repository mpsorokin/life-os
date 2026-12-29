import {
  dayTotal,
  focusOn,
  habitsOn,
  isHabitDone,
  tasksOn,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { totalLabel } from './cards.ts';

// The numbers of the chosen day alone. What belongs to a week has its own cards.
export function summaryOf(planner: Planner, day: string, today: string) {
  const { done, total } = dayTotal(planner, day);
  const tasks = tasksOn(planner, day);
  const habits = habitsOn(planner, day);
  // Before the day comes there is a plan, not a score.
  const isAhead = day > today && done === 0;
  return {
    total,
    isAhead,
    share: total === 0 ? 0 : done / total,
    tasks: { done: tasks.filter((t) => t.done).length, total: tasks.length },
    habits: {
      done: habits.filter((h) => isHabitDone(planner, h, day)).length,
      total: habits.length,
    },
    focus: focusOn(planner, day),
    about:
      isAhead && total > 0
        ? `${counted(total, 'thing')} planned.`
        : totalLabel(planner, day),
  };
}
