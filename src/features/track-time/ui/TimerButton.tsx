import {
  runningEntry,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { runningName, startTracking, stopTracking } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
}

// Starts and stops the timer of a task
export function TimerButton({ planner, task }: Props) {
  const running = runningEntry(planner)?.task === task.id;
  if (task.done && !running) return null;
  const other = running ? null : runningName(planner);
  const action = running
    ? 'Stop the timer'
    : other === null
      ? 'Start the timer'
      : 'Switch the timer';
  return (
    <button
      type="button"
      className="icon-button timer-button"
      title={other === null ? action : `${action}, “${other}” stops`}
      aria-label={`${action}: ${task.title}${other === null ? '' : `, “${other}” stops`}`}
      data-running={running || undefined}
      onClick={() =>
        running
          ? stopTracking()
          : startTracking({
              project: task.project ?? null,
              note: task.title,
              task: task.id,
            })
      }
    >
      <Icon name={running ? 'square' : 'play'} />
    </button>
  );
}
