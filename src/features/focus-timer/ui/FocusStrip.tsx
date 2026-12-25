import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { finishTimer } from '../model.ts';
import { useTimer } from '../useTimer.ts';
import './focusCard.css';

// A session that is on, for a page without the card of the timer
export function FocusStrip() {
  const { timer, running, clock, share, ...labels } = useTimer();
  if (!timer.id) return null;
  return (
    <section
      className="focus-strip"
      aria-label="Focus session"
      style={shareStyle(share)}
    >
      <span>{timer.rest ? 'Break' : 'Focus'}</span>
      <b role="timer" aria-label={`${clock} left`}>
        {clock}
      </b>
      <button
        type="button"
        className="icon-button"
        aria-label={labels.playLabel}
        onClick={labels.play}
      >
        <Icon name={running ? 'pause' : 'play'} />
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={labels.finishLabel}
        onClick={finishTimer}
      >
        <Icon name="check" />
      </button>
    </section>
  );
}
