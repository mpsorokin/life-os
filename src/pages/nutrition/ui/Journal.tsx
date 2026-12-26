import { useState } from 'react';
import { nutrientsIn, type FoodLog } from '@/entities/planner/index.ts';
import { counted, fullDate, isDay } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { countedLabels } from '../model/amounts.ts';

interface Props {
  logs: readonly FoodLog[];
  day: string;
  today: string;
  onDay: (day: string) => void;
  onAdd: () => void;
  onEdit: (log: FoodLog) => void;
}

// The entries of the chosen day in the order they were written down
export default function Journal(props: Props) {
  const { logs, day, today } = props;
  // A date that is not finished or is ahead stays in its field until it is left.
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <section className="card food-journal" aria-label="Journal">
      <div className="card-top">
        <h2>{day === today ? 'Today' : fullDate(day)}</h2>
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
        <ul>
          {logs.map((log) => {
            const { kcal, protein, fat, carbs } = countedLabels(
              nutrientsIn(log.per100, log.grams),
            );
            return (
              <li key={log.id}>
                <p>
                  <b>{log.name}</b>
                  <span>
                    {log.grams} g: protein {protein}, fat {fat}, carbs {carbs}
                  </span>
                </p>
                <strong>{kcal} kcal</strong>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit ${log.name}, ${log.grams} g`}
                  onClick={() => props.onEdit(log)}
                >
                  <Icon name="pencil" />
                </button>
              </li>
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
