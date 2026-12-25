import { useRef, useState } from 'react';
import {
  canFinish,
  changePlanner,
  correctWorkout,
  markFilled,
  openSets,
  workoutTitle,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isSame, shortDate, useFocusNext } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { sizeLabel } from '../model/journal.ts';
import { hasWrongField } from '../model/wrongField.ts';
import Exercises from './Exercises.tsx';
import MinutesField from './MinutesField.tsx';
import OpenSets from './OpenSets.tsx';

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

  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const [asks, setAsks] = useState(false);
  const { filled, empty } = openSets(value);
  const hasOpen = filled.length + empty.length > 0;
  const isAsking = asks && hasOpen && !hasChanged;

  const save = (mark: boolean) => {
    if (hasWrongField(root.current)) return;
    const next = mark ? markFilled(value) : value;
    changePlanner((p) => correctWorkout(p, before, next), 'Workout saved');
    onClose();
  };

  return (
    <Dialog title={`Workout, ${shortDate(workout.date)}`} onClose={onClose}>
      <div ref={root} className="workout-editor">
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
        {isAsking && (
          <OpenSets
            workout={value}
            verb="Save"
            onGo={save}
            onCancel={() => {
              focusNext('.workout-save');
              setAsks(false);
            }}
          />
        )}
        <div className="form-actions">
          {!isAsking && (
            <button
              type="button"
              className="btn workout-save"
              disabled={hasChanged || !canFinish(value)}
              onClick={() => {
                if (!hasOpen) save(false);
                else if (!hasWrongField(root.current)) setAsks(true);
              }}
            >
              Save
            </button>
          )}
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
