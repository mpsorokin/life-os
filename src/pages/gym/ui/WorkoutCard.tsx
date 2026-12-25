import {
  bestSet,
  changeDraft,
  changePlanner,
  finishWorkout,
  lengthLabel,
  workoutTitle,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isDay, shortDate } from '@/shared/lib/index.ts';
import Exercises from './Exercises.tsx';
import MinutesField from './MinutesField.tsx';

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

  const finish = () => {
    changePlanner((p) => {
      const stored = p.workouts.find((w) => w.id === id);
      return stored ? finishWorkout(p, stored) : p;
    }, 'Workout recorded');
    props.onFinished();
  };

  return (
    <section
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
            : (next) => change((w) => ({ ...w, items: next(w.items) }))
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
          <button
            type="button"
            className="btn"
            disabled={!workout.items.some((item) => bestSet(item) > 0)}
            onClick={finish}
          >
            Finish the workout
          </button>
        )}
        <button type="button" className="btn soft" onClick={props.onDelete}>
          Delete
        </button>
      </div>
    </section>
  );
}
