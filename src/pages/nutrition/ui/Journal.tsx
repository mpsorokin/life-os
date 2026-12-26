import { useState } from 'react';
import {
  changeWithUndo,
  findMeal,
  repeatFood,
  type FoodLog,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { clockOf, counted, fullDate, isDay, uid } from '@/shared/lib/index.ts';
import EntryRow from './EntryRow.tsx';

interface Props {
  planner: Planner;
  logs: readonly FoodLog[];
  day: string;
  today: string;
  onDay: (day: string) => void;
  onAdd: () => void;
  onEdit: (log: FoodLog) => void;
  onRecipe: (meal: Meal) => void;
}

// The entries of the chosen day in the order they were written down
export default function Journal(props: Props) {
  const { logs, day, today } = props;
  // A date that is not finished or is ahead stays in its field until it is left.
  const [typed, setTyped] = useState<string | null>(null);
  const repeat = ({ id, name }: FoodLog) => {
    const copy = { id: uid(), day: today, time: clockOf(Date.now()) };
    changeWithUndo((p) => repeatFood(p, id, copy), `${name} added to today`);
  };
  return (
    <section className="card food-journal" aria-label="Journal">
      <div className="card-top">
        <h2 tabIndex={-1}>{day === today ? 'Today' : fullDate(day)}</h2>
        {logs.length > 0 && (
          <span>{counted(logs.length, 'entry', 'entries')}</span>
        )}
      </div>
      <div className="food-tools">
        <button type="button" className="btn" onClick={props.onAdd}>
          Add food
        </button>
        <input
          type="date"
          aria-label="Day of the journal"
          max={today}
          value={typed ?? day}
          onChange={({ target: { value } }) => {
            const isTaken = isDay(value) && value <= today;
            setTyped(isTaken ? null : value);
            if (isTaken) props.onDay(value);
          }}
          onBlur={() => setTyped(null)}
        />
      </div>
      {logs.length > 0 ? (
        <ul className="food-rows">
          {logs.map((log) => {
            const meal =
              log.kind === 'meal' && findMeal(props.planner, log.mealId);
            return (
              <EntryRow
                key={log.id}
                log={log}
                onEdit={() => props.onEdit(log)}
                onRepeat={day < today ? () => repeat(log) : undefined}
                onRecipe={meal ? () => props.onRecipe(meal) : undefined}
              />
            );
          })}
        </ul>
      ) : (
        <p className="muted">
          No entries. It only means that nothing was written down for this day.
        </p>
      )}
    </section>
  );
}
