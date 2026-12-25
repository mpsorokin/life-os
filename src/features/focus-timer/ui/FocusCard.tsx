import {
  focusOn,
  lengthLabel,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, Segment, shareStyle } from '@/shared/ui/index.ts';
import { finishTimer, idleTimer, timerStore } from '../model.ts';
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
          onChange={(length) => timerStore.set(idleTimer(length))}
        />
      )}
    </section>
  );
}
