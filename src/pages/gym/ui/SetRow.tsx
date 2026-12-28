import { useRef } from 'react';
import type { WeightUnit } from '@/entities/account/index.ts';
import {
  doneSets,
  editSet,
  isAhead,
  isFilled,
  type WorkoutItem,
  type WorkoutSet,
} from '@/entities/planner/index.ts';
import {
  LoadInput,
  RepsInput,
  setLabel,
} from '@/features/pick-exercise/index.ts';
import { CheckButton, Icon } from '@/shared/ui/index.ts';

interface Props {
  exercise: string;
  set: WorkoutSet;
  number: number;
  letter: string; // of the exercise in its superset, or nothing
  previous: WorkoutItem | undefined;
  units: WeightUnit;
  onChange: (change: (set: WorkoutSet) => WorkoutSet) => void;
  onMark: (completed: boolean) => void; // by hand, after the change
  onUseLast?: () => void; // while the set is empty and there is a last time
  onRemove: () => void;
}

export default function SetRow(props: Props) {
  const { set, previous, units, onChange } = props;
  const { target } = set;
  const name = `${props.exercise}, set ${props.number}`;
  const last = doneSets(previous)[props.number - 1];
  // Typing other reps into a done set clears the field on the way. The mark comes
  // back with the new reps, but not one that the user has taken away.
  const wasDone = useRef(false);
  return (
    <li
      className="set"
      data-set={set.id}
      data-done={set.completed || undefined}
    >
      <span className="set-number">
        {props.letter}
        {props.number}
      </span>
      {(target ?? last) && (
        <span className="set-last">
          {target && <b>Target {setLabel(target, units)}</b>}
          {last && (
            <span>
              Last time {setLabel(last, units)}
              {previous?.loadUnclear && ', weight not clear'}
            </span>
          )}
          {props.onUseLast && (
            <button
              type="button"
              className="set-use"
              aria-label={`${name}: use last time`}
              onClick={props.onUseLast}
            >
              Use last
            </button>
          )}
        </span>
      )}
      <RepsInput
        className="field set-reps"
        label={`${name}, reps`}
        value={set.reps}
        isAhead={isAhead(set, previous)}
        onFocus={() => {
          wasDone.current = set.completed;
        }}
        onChange={(reps) => {
          const completed = wasDone.current;
          onChange((now) => editSet(now, { reps, completed }));
        }}
      />
      <LoadInput
        className="field set-load"
        label={`${name}, weight`}
        units={units}
        value={set.loadKg}
        onChange={(loadKg) => onChange((now) => editSet(now, { loadKg }))}
      />
      <CheckButton
        checked={set.completed}
        disabled={!isFilled(set)}
        label={`${name}, done`}
        onToggle={() => {
          const completed = !set.completed;
          wasDone.current = completed;
          onChange((now) => editSet(now, { completed }));
          props.onMark(completed);
        }}
      />
      <button
        type="button"
        className="icon-button set-remove"
        aria-label={`Remove: ${name}`}
        onClick={props.onRemove}
      >
        <Icon name="x" />
      </button>
    </li>
  );
}
