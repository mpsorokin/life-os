import { Link } from 'react-router';
import type { WeightUnit } from '@/entities/account/index.ts';
import {
  GYM_METRICS,
  type DayRange,
  type GymMetric,
  type GymResult,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  gymValueLabel,
  resultNote,
  setLabel,
} from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, fullDateShort } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import { exerciseStats, periodLabel } from '../model/dashboard.ts';

function Trend({ series }: { series: GymResult[] }) {
  if (series.length < 2) return null;
  const values = series.map((result) => result.value);
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  const points = values.map(
    (value, i) =>
      `${(i * 100) / (values.length - 1)},${span ? 29 - (26 * (value - low)) / span : 16}`,
  );
  return (
    <svg
      className="gym-trend"
      aria-hidden="true"
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
    >
      <polyline points={points.join(' ')} />
    </svg>
  );
}

interface Props {
  planner: Planner;
  range: DayRange;
  units: WeightUnit;
  metric: GymMetric;
  onMetric: (metric: GymMetric) => void;
  linkTo: (id: string) => string;
}

export default function ExerciseStats({
  planner,
  range,
  units,
  metric,
  onMetric,
  linkTo,
}: Props) {
  const rows = exerciseStats(planner, range, metric);
  if (!rows.length) return null;

  const value = (result: GymResult | undefined, by: GymMetric) =>
    result ? (
      <Link to={linkTo(result.workoutId)} title={resultNote(by, result, units)}>
        <b>{gymValueLabel(by, result.value, units)}</b>
        <small>{fullDateShort(result.day)}</small>
      </Link>
    ) : (
      <span>—</span>
    );
  return (
    <section className="card gym-performance" aria-label="Exercise progress">
      <div className="card-top">
        <h2>Exercise progress</h2>
        <Segment
          label="Exercise metric"
          options={GYM_METRICS}
          value={metric}
          onChange={onMetric}
        />
      </div>
      <p className="gym-dates">{periodLabel(range)}</p>
      <p className="muted">
        {metric === 'load'
          ? 'Heaviest set per workout.'
          : metric === 'reps'
            ? 'Most reps in one set per workout.'
            : 'Reps × load per workout.'}
        {rows.some((row) => row.metric !== metric) &&
          ' Reps shown when no load is recorded.'}
        {rows.some((row) => row.unclear) &&
          ' Unconfirmed loads are excluded from comparisons and volume.'}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Exercise</th>
            <th scope="col">Latest</th>
            <th scope="col">Best</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">
                <Link to={pathTo.exercise(row.id) + '&metric=' + row.metric}>
                  <span>
                    <b>{row.name}</b>
                    <small>{counted(row.sessions, 'workout')}</small>
                    {row.unclear && (
                      <small className="gym-review">Review load →</small>
                    )}
                  </span>
                  <Trend series={row.series} />
                </Link>
              </th>
              <td>
                {row.lastLogged ? (
                  <Link to={linkTo(row.lastLogged.workoutId)}>
                    <small>Last set</small>
                    <b>{setLabel(row.lastLogged, units)}</b>
                    <small>{fullDateShort(row.lastLogged.day)}</small>
                  </Link>
                ) : (
                  value(row.last, row.metric)
                )}
              </td>
              <td>{value(row.best, row.metric)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
