// The compact look of Today: what of it depends on the cards and the tasks
import type { TodayCard } from '@/entities/account/index.ts';
import { isOverdueTask, type Task } from '@/entities/planner/index.ts';

export const WIDE = '(min-width: 1001px)';
const SHOWN = 3;

const isTasksFirst = (cards: TodayCard[]) => cards[0]?.key === 'tasks';

// The day summary takes the place next to the tasks only where there is one. Otherwise it
// is a line of its own under the date.
export const isSummaryBeside = (cards: TodayCard[], isWide: boolean) =>
  isWide && isTasksFirst(cards) && cards[0]?.size === 'S';

// What a phone shows of the tasks before “Show all”: the first open ones. One that is
// past its deadline is never folded.
export function foldTasks(tasks: Task[], now: Date): Task[] {
  if (tasks.length <= SHOWN) return tasks;
  const open = tasks.filter((task) => !task.done);
  return open.filter((task, i) => i < SHOWN || isOverdueTask(task, now));
}

// The tasks in sight right under the date: the header does not name them once more
export const tasksInSight = (cards: TodayCard[], tasks: Task[], now: Date) =>
  isTasksFirst(cards) ? foldTasks(tasks, now) : [];
