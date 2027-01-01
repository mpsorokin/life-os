import {
  runningEntry,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { Icon, IconButton } from '@/shared/ui/index.ts';
import { runningName, startTracking, stopTracking } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  labelled?: boolean;
}

// Starts and stops the timer of a task
export function TimerButton({ planner, task, labelled }: Props) {
  const running = runningEntry(planner)?.task === task.id;
  if (task.done && !running) return null;
  const other = running ? null : runningName(planner);
  const action = running
    ? 'Stop the timer'
    : other === null
      ? 'Start the timer'
      : 'Switch the timer';
  const label = `${action}: ${task.title}${other === null ? '' : `, “${other}” stops`}`;
  const toggle = () =>
    running
      ? stopTracking()
      : startTracking({
          project: task.project ?? null,
          note: task.title,
          task: task.id,
        });
  const icon = running ? 'square' : 'timer';
  if (labelled)
    return (
      <button
        type="button"
        className="timer-button"
        aria-label={label}
        onClick={toggle}
        data-running={running || undefined}
      >
        <Icon name={icon} />
        {running ? (
          <>
            Stop<span className="track-word"> tracking</span>
          </>
        ) : other ? (
          `Switch from “${other}”`
        ) : (
          'Track time'
        )}
      </button>
    );
  return (
    <IconButton
      icon={icon}
      label={label}
      className="timer-button"
      title={other === null ? action : `${action}, “${other}” stops`}
      data-running={running || undefined}
      onClick={toggle}
    />
  );
}
