import { useState } from 'react';
import { Link } from 'react-router';
import { loadLabel, type WeightUnit } from '@/entities/account/index.ts';
import { gymValueLabel } from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, fullDate, fullDateShort } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { History } from '../model/history.ts';

const PAGE_SIZE = 10;
const HEADINGS = { reps: 'Max reps', load: 'Max load', volume: 'Volume' };

interface Props {
  history: History;
  id: string;
  units: WeightUnit;
}

export default function ExerciseHistory({ history, id, units }: Props) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { sessions, metric, showTotals } = history;
  const label = (value: number) => gymValueLabel(metric, value, units);
  const rows = sessions.slice(-limit).reverse();
  return (
    <section className="card exercise-history" aria-label="Workout history">
      <div className="card-top">
        <h3>Workout history</h3>
        <Link className="add" to={pathTo.workoutsWith(id)}>
          {counted(sessions.length, 'workout')} <Icon name="chevron-right" />
        </Link>
      </div>
      <table aria-label="Results by workout">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Sets · reps × load</th>
            {!showTotals && (
              <th className="exercise-total" scope="col">
                Total reps
              </th>
            )}
            <th scope="col">{showTotals ? 'Total reps' : HEADINGS[metric]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ workoutId, day, sets: group, name, score, reps }) => {
            return (
              <tr key={workoutId}>
                <th scope="row">
                  <Link
                    to={pathTo.workout(workoutId)}
                    aria-label={`${fullDate(day)}. ${name}`}
                  >
                    {fullDateShort(day)}
                    {name !== 'Workout' && <small>{name}</small>}
                  </Link>
                </th>
                <td>
                  <div className="exercise-sets">
                    {group.map(({ setId, itemId, reps, loadKg }) => (
                      <span key={itemId + '/' + setId}>
                        {loadKg === null ? (
                          counted(reps, 'rep')
                        ) : (
                          <>
                            {reps} × {loadLabel(loadKg, units)}
                          </>
                        )}
                      </span>
                    ))}
                  </div>
                  {group.some(({ isUnclear }) => isUnclear) && (
                    <small>Unconfirmed weight</small>
                  )}
                </td>
                {!showTotals && <td className="exercise-total">{reps}</td>}
                <td>
                  <b>
                    {showTotals
                      ? label(reps)
                      : score
                        ? label(score.value)
                        : '—'}
                  </b>
                  {score?.mark === 'record' && score.best !== null && (
                    <small title={`Previous best: ${label(score.best)}`}>
                      New record
                    </small>
                  )}
                  {score?.mark === 'first' && <small>Starting point</small>}
                  {score?.mark === 'repeat' && <small>Matched best</small>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {limit < sessions.length && (
        <button
          type="button"
          className="add"
          onClick={() => setLimit(limit + PAGE_SIZE)}
        >
          <Icon name="chevron-down" /> Show more ({sessions.length - limit}{' '}
          left)
        </button>
      )}
    </section>
  );
}
