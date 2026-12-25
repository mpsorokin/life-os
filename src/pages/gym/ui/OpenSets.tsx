import { useEffect, useRef, type ReactNode } from 'react';
import { profileStore } from '@/entities/account/index.ts';
import { doneItems, openSets, type Workout } from '@/entities/planner/index.ts';
import { setLabel } from '@/features/pick-exercise/index.ts';
import { counted, useStoredValue } from '@/shared/lib/index.ts';

interface Props {
  workout: Workout;
  verb: 'Finish' | 'Save';
  children?: ReactNode; // what is going to be recorded
  onGo: (mark: boolean) => void; // true: what is filled in counts as done
  onCancel: () => void;
}

// The last step before a workout is recorded. Asks about the sets that are not marked
// as done, before they are left out.
export default function OpenSets(props: Props) {
  const { workout, verb, onGo, onCancel } = props;
  const { units } = useStoredValue(profileStore);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.focus(), []);
  const { filled, empty } = openSets(workout);
  const hasDone = doneItems(workout).length > 0;
  const names = [...new Set(empty.map(({ exercise }) => exercise))];
  return (
    <div
      ref={root}
      tabIndex={-1}
      className="workout-ask"
      role="group"
      aria-label={
        verb === 'Finish' ? 'Before finishing' : 'Sets that are not done'
      }
    >
      {props.children}
      {filled.length > 0 && (
        <>
          <p>Filled in, but not marked as done:</p>
          <ul>
            {filled.map(({ exercise, number, set }) => (
              <li key={set.id}>
                {exercise}, set {number}: {setLabel(set, units)}
              </li>
            ))}
          </ul>
        </>
      )}
      {empty.length > 0 && (
        <p>
          {counted(empty.length, 'set')} without reps will be removed:{' '}
          {names.join(', ')}.
        </p>
      )}
      <div className="form-actions">
        {filled.length > 0 && (
          <button type="button" className="btn" onClick={() => onGo(true)}>
            Mark as done and {verb.toLowerCase()}
          </button>
        )}
        {hasDone && (
          <button
            type="button"
            className={filled.length > 0 ? 'btn soft' : 'btn'}
            onClick={() => onGo(false)}
          >
            {filled.length > 0 ? `${verb} without them` : verb}
          </button>
        )}
        <button type="button" className="btn soft" onClick={onCancel}>
          Back to the sets
        </button>
      </div>
    </div>
  );
}
