import {
  taskOpenedWithout,
  workoutTitle,
  type Planner,
  type Task,
  type Workout,
} from '@/entities/planner/index.ts';
import { shortDate } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  workout: Workout;
  task: Task; // the one it belongs to
  onDelete: () => void;
  onClose: () => void;
}

// What happens to the task of a finished workout, before the workout is deleted
export default function DeleteWorkout(props: Props) {
  const { planner, workout, task, onDelete, onClose } = props;
  const opens = taskOpenedWithout(planner, workout.id) !== undefined;
  const hasStep = Boolean(task.step ?? task.goal);
  return (
    <Dialog title="Delete the workout?" onClose={onClose}>
      <p className="workout-delete">
        <b>
          {workoutTitle(workout)}, {shortDate(workout.date)}.
        </b>{' '}
        {opens
          ? `It has closed the task “${task.title}”${hasStep ? ' and its step' : ''}. Without it ${hasStep ? 'both are' : 'the task is'} open again.`
          : `The task “${task.title}” stays ${task.done ? 'done' : 'open'}, only the link to it goes away.`}
      </p>
      <div className="form-actions">
        <button type="button" className="btn" data-autofocus onClick={onDelete}>
          Delete the workout
        </button>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
