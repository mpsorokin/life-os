import {
  changePlanner,
  currentPlanner,
  draftsOf,
  findWorkoutTemplate,
  spanLabel,
  spanOf,
  startPlanned,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { addDays, planDay, shortDate, uid } from '@/shared/lib/index.ts';

// Starts the workout of the task and says where it is. If one goes on already, in this
// tab or in another, it is that one.
export function startTask(task: string, instead?: string | null) {
  const now = Date.now();
  changePlanner((p) =>
    startPlanned(p, task, uid(), planDay(now), now, uid, instead),
  );
  const [started] = draftsOf(currentPlanner());
  return started ? pathTo.workout(started.id) : null;
}

// “Tomorrow, 19:00–20:15”
export function trainingWhen(task: Task, today: string): string {
  const { date } = task;
  const span = date && spanOf(task);
  const day = !date
    ? 'Any day of the week'
    : date === today
      ? 'Today'
      : date === addDays(today, 1)
        ? 'Tomorrow'
        : shortDate(date);
  return span ? `${day}, ${spanLabel(span)}` : day;
}

// What it is done by
export function trainingPlan(planner: Planner, { training }: Task): string {
  if (!training?.template) return 'Without a template';
  const template = findWorkoutTemplate(planner, training.template);
  return template ? `Template “${template.name}”` : 'Its template was deleted';
}
