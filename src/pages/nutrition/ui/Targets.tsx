import { useRef, useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  hasTargets,
  NUTRIENTS,
  removeTargets,
  setTargets,
  targetChanges,
  targetsLabel,
  targetsOn,
  type FoodTargets,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate, isDay } from '@/shared/lib/index.ts';
import { Dialog, hasWrongField, Icon, NumberInput } from '@/shared/ui/index.ts';
import { parseAmount } from '../model/amounts.ts';
import BodyNeeds from './BodyNeeds.tsx';

interface Props {
  planner: Planner;
  day: string; // the day on the page
  onClose: () => void;
}

// Targets of a day from a date on. Earlier days keep those they had.
export default function Targets({ planner, day, onClose }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [from, setFrom] = useState(day);
  const [values, setValues] = useState<FoodTargets>(targetsOn(planner, day));
  const [filled, setFilled] = useState(0); // how often the numbers were worked out
  const changes = targetChanges(planner);
  const isKnown = Object.hasOwn(planner.foodTargets, from);
  // Nothing to end, nothing to set
  const isReady =
    isDay(from) && (hasTargets(values) || changes.some(([d]) => d <= from));

  const open = (next: string) => {
    setFrom(next);
    if (isDay(next)) setValues(targetsOn(planner, next));
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!isReady || hasWrongField(form.current)) return;
    changePlanner((p) => setTargets(p, from, values));
    onClose();
  };
  return (
    <Dialog title="Targets of a day" onClose={onClose}>
      <p className="muted">
        Your own numbers, any of them can stay empty. They hold from the date
        until the next change, and the days before it keep what they had.
      </p>
      <BodyNeeds
        planner={planner}
        onFill={(needs) => {
          setValues(needs);
          setFilled(filled + 1);
        }}
      />
      <form className="food-form" ref={form} onSubmit={submit}>
        <label>
          From
          <input
            type="date"
            required
            value={from}
            onChange={(event) => open(event.target.value)}
          />
        </label>
        <div className="form-pair" key={`${from}/${filled}`}>
          {NUTRIENTS.map(([name, title], i) => {
            const label = `${title}, ${name === 'kcal' ? 'kcal' : 'g'}`;
            return (
              <label key={name}>
                {label}
                <NumberInput
                  isFirst={i === 0 && (from === day || filled > 0)}
                  className="field"
                  label={label}
                  placeholder="No target"
                  inputMode="decimal"
                  hint="A number, zero or more, or nothing."
                  value={values[name]}
                  parse={parseAmount}
                  format={String}
                  onChange={(value) => setValues({ ...values, [name]: value })}
                />
              </label>
            );
          })}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!isReady}>
            Save
          </button>
          {isKnown && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                changeWithUndo(
                  (p) => removeTargets(p, from),
                  `Targets from ${fullDate(from)} deleted`,
                );
                onClose();
              }}
            >
              Delete
            </button>
          )}
        </div>
      </form>
      {changes.length > 0 && (
        <section className="food-list" aria-label="Changes of the targets">
          <h3>Changes</h3>
          <ul className="food-rows">
            {changes.map(([start, targets]) => (
              <li key={start}>
                <p>
                  <b>From {fullDate(start)}</b>
                  <span>{targetsLabel(targets)}</span>
                </p>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit the targets from ${fullDate(start)}`}
                  onClick={() => open(start)}
                >
                  <Icon name="pencil" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}
