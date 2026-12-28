import { useRef, useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  hasTargets,
  NO_TARGETS,
  NUTRIENTS,
  removeTargets,
  setTargets,
  targetChanges,
  targetsLabel,
  targetsOn,
  type FoodTargets,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, fullDate, isDay } from '@/shared/lib/index.ts';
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
  const [filled, setFilled] = useState(0); // how often the numbers were put in at once
  const [shown, setShown] = useState(day); // the day whose targets were put in last
  const [isTouched, setIsTouched] = useState(false); // since then
  const changes = targetChanges(planner);
  const isKnown = Object.hasOwn(planner.foodTargets, from);
  const isReady = isDay(from) && hasTargets(values);
  // The day before the next change, until which what is set here holds
  const next = changes.filter(([start]) => start > from).at(-1)?.[0];
  const until = next && addDays(next, -1);
  const canEnd = isDay(from) && hasTargets(targetsOn(planner, from));
  // Asked for from the history while something typed is not saved
  const [asked, setAsked] = useState<string | null>(null);

  const show = (date: string) => {
    setShown(date);
    setValues(targetsOn(planner, date));
    setIsTouched(false);
  };
  // Another date brings its own targets only until something is typed.
  const changeFrom = (next: string) => {
    setFrom(next);
    if (isDay(next) && !isTouched) show(next);
  };
  const edit = (start: string) => {
    setAsked(null);
    setFrom(start);
    show(start);
    setFilled(filled + 1);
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
          setIsTouched(true);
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
            onChange={(event) => changeFrom(event.target.value)}
          />
        </label>
        {isDay(from) && (
          <p className="muted">
            {until
              ? from === until
                ? `Holds on ${fullDate(from)} only, the next change is the day after.`
                : `Holds from ${fullDate(from)} to ${fullDate(until)}, then the next change begins.`
              : `Holds from ${fullDate(from)} on.`}
          </p>
        )}
        {isTouched && isKnown && from !== shown && (
          <p className="muted" role="status">
            Save replaces the targets that are set from this day.
          </p>
        )}
        <div className="form-pair" key={filled}>
          {NUTRIENTS.map(([name, title], i) => {
            const label = `${title}, ${name === 'kcal' ? 'kcal' : 'g'}`;
            return (
              <label key={name}>
                {label}
                <NumberInput
                  isFirst={i === 0}
                  className="field"
                  label={label}
                  placeholder="No target"
                  inputMode="decimal"
                  hint="A number, zero or more, or nothing."
                  value={values[name]}
                  parse={parseAmount}
                  format={String}
                  onChange={(value) => {
                    setValues({ ...values, [name]: value });
                    setIsTouched(true);
                  }}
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
          {canEnd && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                changeWithUndo(
                  (p) => setTargets(p, from, NO_TARGETS),
                  `No targets from ${fullDate(from)}`,
                );
                onClose();
              }}
            >
              End targets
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
                  onClick={() => {
                    if (isTouched) setAsked(start);
                    else edit(start);
                  }}
                >
                  <Icon name="pencil" />
                </button>
                {asked === start && (
                  <div className="food-asked" role="alert">
                    <p>What you typed above is not saved.</p>
                    <button
                      type="button"
                      className="btn soft"
                      onClick={() => setAsked(null)}
                    >
                      Keep typing
                    </button>
                    <button
                      type="button"
                      className="btn soft"
                      onClick={() => edit(start)}
                    >
                      Replace it
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}
