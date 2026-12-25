import { Icon } from '@/shared/ui/index.ts';
import { isOverdueTask } from '../model/planner.ts';
import { repeatOf } from '../model/tasks/repeats.ts';
import { dueLabel } from '../model/tasks/schedule.ts';
import type { Planner, Task } from '../model/types.ts';

// An en space: it stays at the end of the line if what follows wraps.
export const GAP = '\u2002';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
}

// Marks after the place of a task: it repeats, it has a deadline
export function TaskMarks({ planner, task, now }: Props) {
  return (
    <>
      {repeatOf(planner, task.id) && (
        <>
          {GAP}
          <i role="img" aria-label="repeats">
            <Icon name="repeat" />
          </i>
        </>
      )}
      {task.due && (
        <>
          {GAP}
          <em data-late={isOverdueTask(task, now) || undefined}>
            {dueLabel(task.due)}
          </em>
        </>
      )}
    </>
  );
}
