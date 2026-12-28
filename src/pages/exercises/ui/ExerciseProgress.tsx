import { Link } from 'react-router';
import type { WeightUnit } from '@/entities/account/index.ts';
import {
  bestIn,
  GYM_METRICS,
  type GymMetric,
  type GymResult,
} from '@/entities/planner/index.ts';
import { gymValueLabel, resultNote } from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  fullDate,
  fullDateShort,
  useToday,
} from '@/shared/lib/index.ts';
import { LineChart, Segment } from '@/shared/ui/index.ts';
import type { History } from '../model/history.ts';

const ABOUT = {
  reps: 'Most reps in a single set',
  load: 'Heaviest set per workout',
  volume: 'Total reps × load across weighted sets',
};

interface Props {
  history: History;
  units: WeightUnit;
  onMetric: (metric: GymMetric) => void;
}

export default function ExerciseProgress({ history, units, onMetric }: Props) {
  const today = useToday();
  const { results, metric, sessions, showTotals } = history;
  const label = (value: number) => gymValueLabel(metric, value, units);
  const latest = results.at(-1);
  const best = bestIn(results);
  const isMatched =
    latest && best && latest !== best && latest.value === best.value;
  const now = bestIn(results, { from: addDays(today, -27), to: today });
  const before = bestIn(results, {
    from: addDays(today, -55),
    to: addDays(today, -28),
  });
  const difference = now && before ? now.value - before.value : null;
  const lastSession = sessions.at(-1);
  const points = showTotals
    ? sessions.map(({ workoutId, day, reps }) => ({
        id: workoutId,
        name: fullDateShort(day),
        line: reps,
        dot: reps,
        text: (
          <>
            <b>{label(reps)}</b> · {fullDateShort(day)}
          </>
        ),
      }))
    : results.map((result) => ({
        id: result.workoutId,
        name: fullDateShort(result.day),
        line: result.value,
        dot: result.value,
        text: (
          <>
            <b>{label(result.value)}</b> · {fullDateShort(result.day)} ·{' '}
            {resultNote(metric, result, units)}
          </>
        ),
      }));
  const values = points.map(({ line }) => line);
  const most = Math.max(...values);
  const least = Math.min(...values);
  const margin = Math.max(1, Math.ceil((most - least) / 6));
  const caption = showTotals
    ? 'Total reps per workout · weights unconfirmed'
    : ABOUT[metric];
  const summary = (name: string, result: GymResult, note = '') => (
    <Link
      to={pathTo.workout(result.workoutId)}
      title={resultNote(metric, result, units)}
    >
      <span>{name}</span>
      <b>{label(result.value)}</b>
      <span>{fullDateShort(result.day)}</span>
      {note && <span>{note}</span>}
    </Link>
  );

  return (
    <section className="card exercise-progress" aria-label="Progress">
      <div className="card-top">
        <h3>Progress</h3>
        <Segment
          label="Compare by"
          options={GYM_METRICS}
          value={metric}
          onChange={onMetric}
        />
      </div>
      {points.length ? (
        <>
          <div className="exercise-best">
            {showTotals && lastSession && (
              <Link to={pathTo.workout(lastSession.workoutId)}>
                <span>Latest</span>
                <b>{label(lastSession.reps)}</b>
                <span>
                  {counted(lastSession.sets.length, 'set')} ·{' '}
                  {fullDateShort(lastSession.day)}
                </span>
              </Link>
            )}
            {latest &&
              summary('Latest', latest, isMatched ? 'Matches the best' : '')}
            {best && summary('Best so far', best)}
          </div>
          <LineChart
            key={metric}
            label={caption}
            scale={label}
            margin={margin}
            points={points}
          >
            <p>{caption}</p>
          </LineChart>
          {now && before && difference !== null && (
            <p className="exercise-comparison">
              Last 4 weeks{' '}
              <Link
                to={pathTo.workout(now.workoutId)}
                title={fullDate(now.day)}
              >
                {label(now.value)}
              </Link>{' '}
              (
              {difference === 0
                ? 'same as'
                : `${label(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than`}{' '}
              in the 4 weeks before,{' '}
              <Link
                to={pathTo.workout(before.workoutId)}
                title={fullDate(before.day)}
              >
                {label(before.value)}
              </Link>
              )
            </p>
          )}
        </>
      ) : (
        <p className="muted">
          No weights that can be compared. Check the sets below or switch to
          reps.
        </p>
      )}
    </section>
  );
}
