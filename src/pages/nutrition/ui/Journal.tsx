import { useState } from 'react';
import {
  changeWithUndo,
  findMeal,
  repeatFood,
  type FoodLog,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';
import { clockOf, uid } from '@/shared/lib/index.ts';
import EntryRow from './EntryRow.tsx';

interface Props {
  planner: Planner;
  logs: readonly FoodLog[];
  day: string;
  today: string;
  onEdit: (log: FoodLog) => void;
  onRecipe: (meal: Meal) => void;
}

// The entries of the chosen day in the order they were written down
export default function Journal(props: Props) {
  const { logs, day, today } = props;
  const [hasMacros, setMacros] = useState(false);
  const repeat = ({ id, name }: FoodLog) => {
    const copy = { id: uid(), day: today, time: clockOf(Date.now()) };
    changeWithUndo((p) => repeatFood(p, id, copy), `${name} added to today`);
  };
  return (
    <section className="card food-journal" aria-label="Journal">
      <div className="card-top">
        <h2 tabIndex={-1}>Journal</h2>
        {logs.length > 0 && (
          <button
            type="button"
            className="food-pill"
            onClick={() => setMacros(!hasMacros)}
          >
            {hasMacros ? 'Hide macros' : 'Show macros'}
          </button>
        )}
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
                hasMacros={hasMacros}
                onEdit={() => props.onEdit(log)}
                onRepeat={day < today ? () => repeat(log) : undefined}
                onRecipe={meal ? () => props.onRecipe(meal) : undefined}
              />
            );
          })}
        </ul>
      ) : (
        <p className="food-empty">Nothing logged for this day.</p>
      )}
    </section>
  );
}
