import { useState } from 'react';
import {
  bestSet,
  changePlanner,
  correctWorkout,
  workoutTitle,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isSame, shortDate } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { sizeLabel } from '../model/journal.ts';
import Exercises from './Exercises.tsx';
import MinutesField from './MinutesField.tsx';

interface Props {
  planner: Planner;
  workout: Workout; // as it was when the editor was opened
  onClose: () => void;
}

// Corrects a finished workout on a copy: the plan changes once, by Save.
export default function WorkoutEditor({ planner, workout, onClose }: Props) {
  const [value, setValue] = useState(workout);
  // The stored version that the copy is going to replace
  const [before, setBefore] = useState<Workout | undefined>(workout);
  const stored = planner.workouts.find(({ id }) => id === workout.id);
  const hasChanged = !isSame(stored, before);

  const save = () => {
    changePlanner((p) => correctWorkout(p, before, value), 'Workout saved');
    onClose();
  };

  return (
    <Dialog title={`Workout, ${shortDate(workout.date)}`} onClose={onClose}>
      <div className="workout-editor">
        <label>
          Name
          <input
            data-autofocus
            placeholder="Workout"
            value={value.name}
            onChange={(event) =>
              setValue({ ...value, name: event.target.value })
            }
          />
        </label>
        <Exercises
          planner={planner}
          workout={value}
          onChange={(change) =>
            setValue((now) => ({ ...now, items: change(now.items) }))
          }
        />
        <MinutesField
          minutes={value.minutes}
          onChange={(minutes) => setValue({ ...value, minutes })}
        />
        {hasChanged && (
          <div className="workout-conflict" role="alert">
            <p>
              {stored
                ? `Another tab has changed this workout. There it is “${workoutTitle(stored)}”: ${sizeLabel(stored)}.`
                : 'Another tab has deleted this workout. Saving puts it back.'}
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="btn soft"
                onClick={() => setBefore(stored)}
              >
                Keep mine
              </button>
              {stored && (
                <button
                  type="button"
                  className="btn soft"
                  onClick={() => {
                    setValue(stored);
                    setBefore(stored);
                  }}
                >
                  Take the other one
                </button>
              )}
            </div>
          </div>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={
              hasChanged || !value.items.some((item) => bestSet(item) > 0)
            }
            onClick={save}
          >
            Save
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
