import { IconButton, shareStyle } from '@/shared/ui/index.ts';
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
