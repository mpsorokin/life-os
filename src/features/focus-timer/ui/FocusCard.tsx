import { useEffect, useState } from 'react';
import {
  focusOn,
  lengthLabel,
  type Planner,
} from '@/entities/planner/index.ts';
import { pad2, useStoredValue } from '@/shared/lib/index.ts';
import { Icon, Segment, shareStyle } from '@/shared/ui/index.ts';
import {
  finishTimer,
  idleTimer,
  leftOf,
  pauseTimer,
  startTimer,
  timerStore,
} from '../model.ts';
import { focusSettings } from '../settings.ts';
import './focusCard.css';

const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${pad2(seconds % 60)}`;
};

export function FocusCard({
  planner,
  today,
}: {
  planner: Planner;
  today: string;
}) {
  const timer = useStoredValue(timerStore);
  const { lengths } = useStoredValue(focusSettings);
  const [now, setNow] = useState(() => Date.now());
  const running = timer.endsAt !== null;
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, [running]);

  const total = timer.length * 60_000;
  const left = Math.min(total, leftOf(timer, now));
  const spent = focusOn(planner, today);
  return (
    <section className="card focus" style={shareStyle(1 - left / total)}>
      <div className="card-top">
        <h2>{timer.rest ? 'Break' : 'Focus'}</h2>
        <span>
          {spent > 0 ? `${lengthLabel(spent)} today` : 'No distractions'}
        </span>
      </div>
      <div className="focus-main">
        <b role="timer" aria-label={`${clock(left)} left`}>
          {clock(left)}
        </b>
        <button
          type="button"
          className="focus-play"
          aria-label={
            running
              ? 'Pause'
              : timer.rest
                ? 'Go on with the break'
                : 'Start focus'
          }
          onClick={() => {
            setNow(Date.now());
            if (running) pauseTimer();
            else startTimer();
          }}
        >
          <Icon name={running ? 'pause' : 'play'} />
        </button>
      </div>
      <i className="focus-bar" />
      {timer.id ? (
        <button type="button" className="add" onClick={finishTimer}>
          <Icon name="check" />
          {timer.rest ? 'End the break' : 'Finish and record'}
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
