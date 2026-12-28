import type { Task } from '@/entities/planner/index.ts';
import { IconButton } from '@/shared/ui/index.ts';
import { askToMove, type MoveRequest } from '../model.ts';

interface Props extends Omit<MoveRequest, 'id'> {
  task: Task;
}

// Opens the ways to move a task. What is done stays where it was done.
export function MoveButton({ task, ...request }: Props) {
  if (task.done) return null;
  return (
    <IconButton
      icon="calendar-clock"
      label={`Move to another time: ${task.title}`}
      title="Move to another time"
      onClick={() => askToMove({ ...request, id: task.id })}
    />
  );
}
