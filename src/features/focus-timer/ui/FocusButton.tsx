import type { Task } from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { startFocus, timerStore } from '../model.ts';
import { showTimer, TIMER_ID } from '../showTimer.ts';
import { useTimer } from '../useTimer.ts';

// Starts a session for a task. While one is on, for this task or not, it leads to the
// timer instead: a session never changes its task by itself.
export function FocusButton({
  task,
  showLength,
}: {
  task: Task;
  showLength?: boolean;
}) {
  const { timer, clock, isPaused } = useTimer();
  const isOn = timer.id !== null;
  const isMine = isOn && !timer.rest && timer.task === task.id;
  const what = isMine
    ? 'this task is in focus'
    : `${timer.rest ? 'a break' : 'another session'} is on`;
  const name = !isOn
    ? `Start focus, ${timer.length} min: ${task.title}`
    : `Open the focus timer, ${what}${isPaused ? ', paused' : ''}`;
  return (
    <button
      type="button"
      className="focus-button"
      data-paused={(isMine && isPaused) || undefined}
      aria-label={name}
      title={name}
      aria-controls={isOn ? TIMER_ID : undefined}
      onClick={() => {
        // Another tab may have started one.
        if (timerStore.get().id === null) startFocus(task.id);
        else showTimer();
      }}
    >
      <Icon name={isOn ? 'timer' : 'play'} />
      {isMine ? (
        <b>{isPaused ? 'Paused' : clock}</b>
      ) : (
        <span>Focus{showLength && !isOn && ' · ' + timer.length + ' min'}</span>
      )}
    </button>
  );
}
