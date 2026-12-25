import { useRef } from 'react';
import {
  addRest,
  elapsedOf,
  MORE_REST,
  pauseWorkout,
  REST_SECONDS,
  restLeft,
  resumeWorkout,
  withoutRest,
  type SetPlace,
  type Workout,
  type WorkoutClock,
} from '@/entities/planner/index.ts';
import { clockOf, timeLabel, useFocusNext } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { stopwatchLabel } from '../model/labels.ts';
import { useSecond } from '../model/useSecond.ts';

interface Props {
  workout: Workout;
  clock: WorkoutClock;
  offersRest: boolean; // a set has just been done
  next: SetPlace | undefined;
  onChange: (change: (workout: Workout) => Workout) => void;
  onRest: (seconds: number) => void;
  onNoRest: () => void;
  onNext: (set: string) => void;
}

// The clock of a workout that goes on, the rest and the set that comes next. It stays
// in sight. Only this part is drawn every second.
export default function SessionBar(props: Props) {
  const { workout, clock, next, onChange } = props;
  const isPaused = clock.pausedAt !== undefined;
  const now = useSecond(!isPaused);
  const left = restLeft(workout, now);
  const isOver = workout.rest !== undefined && left < 1000;
  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const start = timeLabel(clockOf(clock.startedAt));
  return (
    <section ref={root} className="session" aria-label="Workout clock">
      <div className="session-row">
        <div className="session-time">
          <b role="timer">{stopwatchLabel(elapsedOf(clock, now))}</b>
          <small>{isPaused ? 'Paused' : `From ${start}`}</small>
        </div>
        <button
          type="button"
          className="icon-button session-pause"
          aria-label={isPaused ? 'Go on with the workout' : 'Pause the workout'}
          onClick={() =>
            onChange((w) =>
              isPaused
                ? resumeWorkout(w, Date.now())
                : pauseWorkout(w, Date.now()),
            )
          }
        >
          <Icon name={isPaused ? 'play' : 'pause'} />
        </button>
        {next && (
          <button
            type="button"
            className="session-next"
            onClick={() => props.onNext(next.set.id)}
          >
            <small>Next</small>
            <span>
              {next.item.exercise}, set {next.number}
            </span>
          </button>
        )}
      </div>
      {workout.rest ? (
        <div
          className="session-row session-rest"
          role="group"
          aria-label="Rest"
        >
          <span>
            {isOver ? (
              'Rest is over'
            ) : (
              <>
                Rest <b role="timer">{stopwatchLabel(left)}</b>
              </>
            )}
          </span>
          <button
            type="button"
            className="btn soft"
            aria-label={`${MORE_REST} seconds more`}
            onClick={() => onChange((w) => addRest(w, Date.now()))}
          >
            +{MORE_REST} s
          </button>
          <button
            type="button"
            className="btn soft session-skip"
            onClick={() => {
              focusNext('.session-next', '.session-pause');
              props.onNoRest();
              onChange(withoutRest);
            }}
          >
            {isOver ? 'Close' : 'Skip'}
          </button>
        </div>
      ) : (
        props.offersRest && (
          <div
            className="session-row session-rest"
            role="group"
            aria-label="Start rest"
          >
            <span>Start rest</span>
            {REST_SECONDS.map((seconds) => (
              <button
                key={seconds}
                type="button"
                className="btn soft"
                aria-label={`Rest for ${seconds} seconds`}
                onClick={() => {
                  focusNext('.session-skip');
                  props.onRest(seconds);
                }}
              >
                {seconds} s
              </button>
            ))}
            <button
              type="button"
              className="icon-button"
              aria-label="No rest"
              onClick={() => {
                focusNext('.session-next', '.session-pause');
                props.onNoRest();
              }}
            >
              <Icon name="x" />
            </button>
          </div>
        )
      )}
      {/* Read out once, when the text appears. The clocks are never read out. */}
      <p className="session-said" aria-live="polite">
        {isOver && 'Rest is over'}
      </p>
    </section>
  );
}
