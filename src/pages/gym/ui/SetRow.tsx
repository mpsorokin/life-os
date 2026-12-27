import { useRef } from 'react';
import {
  formatLoad,
  parseLoad,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  doneSets,
  editSet,
  isAhead,
  isFilled,
  parseReps,
  type WorkoutItem,
  type WorkoutSet,
} from '@/entities/planner/index.ts';
import { setLabel } from '@/features/pick-exercise/index.ts';
import { CheckButton, Icon, NumberInput } from '@/shared/ui/index.ts';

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
      <NumberInput
        className="field set-reps"
        label={`${name}, reps`}
        inputMode="numeric"
        hint="Reps are a whole number from 1 to 999."
        placeholder="–"
        value={set.reps}
        isAhead={isAhead(set, previous)}
        parse={parseReps}
        format={String}
        onFocus={() => {
          wasDone.current = set.completed;
        }}
        onChange={(reps) => {
          const completed = wasDone.current;
          onChange((now) => editSet(now, { reps, completed }));
        }}
      />
      <NumberInput
        className="field set-load"
        label={`${name}, weight, ${units}`}
        inputMode="decimal"
        hint={`A weight is a number like 42.5, up to ${formatLoad(1000, units)} ${units}.`}
        placeholder="–"
        value={set.loadKg}
        parse={(text) => parseLoad(text, units)}
        format={(kg) => formatLoad(kg, units)}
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
