import {
  changePlanner,
  findTask,
  unlinkTask,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { editTask, whenLabel } from '@/features/edit-task/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  workout: Workout;
  onUnlink: () => void; // before the button goes away, for the focus
}

// The task a workout belongs to. It may have been deleted since: the workout stays.
export default function PlannedAs({ planner, workout, onUnlink }: Props) {
  const { id, taskId } = workout;
  if (taskId === undefined) return null;
  const task = findTask(planner, taskId);
  if (task)
    return (
      <button
        type="button"
        className="add workout-task"
        onClick={() => editTask(task)}
      >
        <Icon name="calendar-days" />
        <span>
          Planned as “{task.title}”, {whenLabel(task)}
          {task.done && ', done'}
        </span>
      </button>
    );
  return (
    <p className="muted workout-lost">
      The task it was planned as has been deleted.
      <button
        type="button"
        className="btn soft"
        onClick={() => {
          onUnlink();
          changePlanner((p) => unlinkTask(p, id));
        }}
      >
        Unlink
      </button>
    </p>
  );
}
