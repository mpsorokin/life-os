import { useState, type SubmitEvent } from 'react';
import {
  formatWeight,
  parseWeight,
  weightHint,
  type WeightUnit,
} from '@/entities/account/index.ts';
import { changeWithUndo, setWeight } from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { NumberInput } from '@/shared/ui/index.ts';
import './weightForm.css';

interface Props {
  id?: string; // of the field
  day: string;
  saved: number | undefined; // kilograms, what the day has now
  units: WeightUnit;
  disabled?: boolean;
  canDelete?: boolean;
}

// The weight of one day. With another day or other units it needs a `key` of its own,
// so that what was typed for one day is never written to another.
export function WeightForm(props: Props) {
  const { day, saved, units } = props;
  // undefined: nothing is typed, null: what is typed is not a weight
  const [typed, setTyped] = useState<number | null>();
  const isNew = saved === undefined;
  // The same number on the screen is no change: the stored one may be more exact.
  const canSave =
    typeof typed === 'number' &&
    (isNew || formatWeight(typed, units) !== formatWeight(saved, units));

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!canSave || props.disabled) return;
    changeWithUndo(
      (p) => setWeight(p, day, typed),
      `Weight for ${fullDate(day)} ${isNew ? 'recorded' : 'changed'}`,
    );
    setTyped(undefined);
  };
  return (
    <form className="weight-form" onSubmit={submit}>
      <NumberInput
        id={props.id}
        className="field weight-field"
        label={`Weight, ${units}`}
        placeholder={`Weight, ${units}`}
        inputMode="decimal"
        hint={`${weightHint(units)}.`}
        value={typed === undefined ? (saved ?? null) : typed}
        parse={(text) => parseWeight(text, units)}
        format={(kg) => formatWeight(kg, units)}
        onChange={setTyped}
      />
      <button
        type="submit"
        className="btn dark"
        disabled={!canSave || props.disabled}
      >
        {isNew ? 'Record' : 'Update'}
      </button>
      {props.canDelete && !isNew && (
        <button
          type="button"
          className="add"
          onClick={({ currentTarget: { form } }) => {
            // This button goes away, so the focus moves to the field.
            form?.querySelector('input')?.focus();
            setTyped(undefined);
            changeWithUndo(
              (p) => setWeight(p, day, null),
              `Weight for ${fullDate(day)} deleted`,
            );
          }}
        >
          Delete the entry
        </button>
      )}
    </form>
  );
}
