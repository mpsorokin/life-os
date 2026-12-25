import {
  findTask,
  focusOn,
  lengthLabel,
  runningEntry,
  tasksOn,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, Segment, shareStyle } from '@/shared/ui/index.ts';
import {
  chooseFocusTask,
  finishTimer,
  idleTimer,
  timerStore,
} from '../model.ts';
import { focusSettings } from '../settings.ts';
import { useTimer } from '../useTimer.ts';
import './focusCard.css';

export function FocusCard({
  planner,
  today,
}: {
  planner: Planner;
  today: string;
}) {
  const { timer, running, clock, share, ...labels } = useTimer();
  const { lengths } = useStoredValue(focusSettings);
  const spent = focusOn(planner, today);
  const tracked = findTask(planner, runningEntry(planner)?.task ?? '');
  const task = findTask(planner, timer.task ?? '') ?? tracked;
  const tasks = tasksOn(planner, today).filter(({ done }) => !done);
  const choices =
    task && !tasks.some(({ id }) => id === task.id) ? [task, ...tasks] : tasks;
  return (
    <section className="card focus" style={shareStyle(share)}>
      <div className="card-top">
        <h2>{timer.rest ? 'Break' : 'Focus'}</h2>
        <span>
          {spent > 0 ? `${lengthLabel(spent)} today` : 'No distractions'}
        </span>
      </div>
      <div className="focus-main">
        <b role="timer" aria-label={`${clock} left`}>
          {clock}
        </b>
        <button
          type="button"
          className="focus-play"
          aria-label={labels.playLabel}
          onClick={labels.play}
        >
          <Icon name={running ? 'pause' : 'play'} />
        </button>
      </div>
      <i className="focus-bar" />
      {timer.id && !timer.rest && timer.task && task && (
        <p className="muted focus-task">{task.title}</p>
      )}
      {!timer.id && choices.length > 0 && (
        <select
          className="field"
          aria-label="Task to focus on"
          value={task?.id ?? ''}
          onChange={(event) => chooseFocusTask(event.target.value || null)}
        >
          <option value="">No task</option>
          {choices.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      )}
      {timer.id ? (
        <button type="button" className="add" onClick={finishTimer}>
          <Icon name="check" />
          {labels.finishLabel}
        </button>
      ) : (
        <Segment
          label="How many minutes"
          options={lengths.map((length) => [length, `${length} min`] as const)}
          value={timer.length}
          onChange={(length) =>
            timerStore.set({
              ...idleTimer(length),
              ...(timer.task && { task: timer.task }),
            })
          }
        />
      )}
    </section>
  );
}
