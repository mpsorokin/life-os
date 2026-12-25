import type { Task } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { askToMove, type MoveRequest } from '../model.ts';

interface Props extends Omit<MoveRequest, 'id'> {
  task: Task;
}

// Opens the ways to move a task. What is done stays where it was done.
export function MoveButton({ task, ...request }: Props) {
  if (task.done) return null;
  return (
    <button
      type="button"
      className="icon-button"
      title="Move to another time"
      aria-label={`Move to another time: ${task.title}`}
      onClick={() => askToMove({ ...request, id: task.id })}
    >
      <Icon name="calendar-clock" />
    </button>
  );
}
