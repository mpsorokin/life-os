import {
  runningEntry,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { startTracking, stopTracking } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
}

// Starts and stops the timer of a task
export function TimerButton({ planner, task }: Props) {
  const running = runningEntry(planner)?.task === task.id;
  if (task.done && !running) return null;
  return (
    <button
      type="button"
      className="icon-button timer-button"
      title={running ? 'Stop the timer' : 'Start the timer'}
      aria-label={`${running ? 'Stop the timer' : 'Start the timer'}: ${task.title}`}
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
