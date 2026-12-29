import { findTask, type Planner } from '@/entities/planner/index.ts';
import { IconButton, shareStyle } from '@/shared/ui/index.ts';
import { finishTimer } from '../model.ts';
import { TIMER_ID } from '../showTimer.ts';
import { useTimer } from '../useTimer.ts';
import './focusCard.css';

// A session that is on, for a page without the card of the timer
export function FocusStrip({ planner }: { planner: Planner }) {
  const { timer, running, clock, share, ...labels } = useTimer();
  if (!timer.id) return null;
  const task = timer.rest ? undefined : findTask(planner, timer.task ?? '');
  return (
    <section
      className="focus-strip"
      id={TIMER_ID}
      data-paused={labels.isPaused || undefined}
      aria-label="Focus session"
      style={shareStyle(share)}
    >
      <span>
        {labels.name}
        {task && <small>{task.title}</small>}
      </span>
      <b role="timer" aria-label={`${clock} left`}>
        {clock}
      </b>
      <IconButton
        icon={running ? 'pause' : 'play'}
        label={labels.playLabel}
        onClick={labels.play}
      />
      <IconButton
        icon="check"
        label={labels.finishLabel}
        onClick={finishTimer}
      />
    </section>
  );
}
