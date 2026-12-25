import { useRef, useState } from 'react';
import {
  canFinish,
  changeDraft,
  changePlanner,
  changeWithUndo,
  finishWorkout,
  lengthLabel,
  markFilled,
  openSets,
  workoutTitle,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isDay, shortDate, useFocusNext } from '@/shared/lib/index.ts';
import { hasWrongField } from '../model/wrongField.ts';
import Exercises from './Exercises.tsx';
import MinutesField from './MinutesField.tsx';
import OpenSets from './OpenSets.tsx';

interface Props {
  planner: Planner;
  workout: Workout;
  today: string;
  onStart?: () => void; // not while another workout is unfinished
  onEdit: () => void;
  onFinished: () => void;
  onDelete: () => void;
}

export default function WorkoutCard(props: Props) {
  const { planner, workout, today, onStart } = props;
  const { id, done } = workout;
  const change = (next: (workout: Workout) => Workout) =>
    changePlanner((p) => changeDraft(p, id, next));

  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const [asks, setAsks] = useState(false);
  const { filled, empty } = openSets(workout);
  const hasOpen = filled.length + empty.length > 0;

  const finish = (mark: boolean) => {
    if (hasWrongField(root.current)) return;
    changePlanner((p) => {
      const stored = p.workouts.find((w) => w.id === id);
      return stored ? finishWorkout(p, mark ? markFilled(stored) : stored) : p;
    }, 'Workout recorded');
    props.onFinished();
  };

  return (
    <section
      ref={root}
      id={id}
      tabIndex={-1}
      className="card"
      aria-label={done ? 'Workout' : 'New workout'}
    >
      <div className="card-top workout-top">
        <h2>
          {done
            ? `${workoutTitle(workout)}, ${shortDate(workout.date)}`
            : 'New workout'}
        </h2>
        {!done && (
          <input
            type="date"
            aria-label="Day of the workout"
            max={today}
            value={workout.date}
            onChange={({ target: { value: date } }) => {
              if (isDay(date) && date <= today) change((w) => ({ ...w, date }));
            }}
          />
        )}
      </div>
      {!done && (
        <input
          className="workout-name"
          aria-label="Name of the workout"
          placeholder="Workout"
          value={workout.name}
          onChange={({ target: { value: name } }) =>
            change((w) => ({ ...w, name }))
          }
        />
      )}
      <Exercises
        planner={planner}
        workout={workout}
        onChange={
          done
            ? undefined
            : (next, removed) => {
                const edit = (w: Workout) => ({ ...w, items: next(w.items) });
                if (removed)
                  changeWithUndo((p) => changeDraft(p, id, edit), removed);
                else change(edit);
              }
        }
      />
      {!done && (
        <MinutesField
          minutes={workout.minutes}
          onChange={(minutes) => change((w) => ({ ...w, minutes }))}
        />
      )}
      {done && workout.minutes !== undefined && (
        <p className="muted">It took {lengthLabel(workout.minutes)}</p>
      )}
      {!done && asks && hasOpen && (
        <OpenSets
          workout={workout}
          verb="Finish"
          onGo={finish}
          onCancel={() => {
            focusNext('.workout-finish');
            setAsks(false);
          }}
        />
      )}
      <div className="form-actions">
        {done ? (
          <>
            <button type="button" className="btn soft" onClick={props.onEdit}>
              Edit
            </button>
            {onStart && (
              <button type="button" className="btn" onClick={onStart}>
                New workout
              </button>
            )}
          </>
        ) : (
          !(asks && hasOpen) && (
            <button
              type="button"
              className="btn workout-finish"
              disabled={!canFinish(workout)}
              onClick={() => {
                if (!hasOpen) finish(false);
                else if (!hasWrongField(root.current)) setAsks(true);
              }}
            >
              Finish the workout
            </button>
          )
        )}
        <button type="button" className="btn soft" onClick={props.onDelete}>
          Delete
        </button>
      </div>
    </section>
  );
}
