import { Link } from 'react-router';
import type { WeightUnit } from '@/entities/account/index.ts';
import {
  bestIn,
  GYM_METRICS,
  performedSets,
  resultsOf,
  setsByExercise,
  workoutTitle,
  type GymMetric,
  type GymResult,
  type Planner,
} from '@/entities/planner/index.ts';
import { gymValueLabel, resultNote } from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  dayAndMonthShort,
  fullDate,
  useToday,
} from '@/shared/lib/index.ts';
import { Columns, Segment } from '@/shared/ui/index.ts';

const SHOWN = 30; // columns that fit a phone
const WEEKS = 28; // days in each of the two windows

const ABOUT: Record<GymMetric, string> = {
  reps: 'The most reps in a set, whatever the weight was.',
  load: 'The heaviest set, as it was entered.',
  volume: 'Reps × weight of one workout, only the sets with a weight.',
};

interface Props {
  planner: Planner;
  id: string;
  metric: GymMetric | undefined;
  units: WeightUnit;
  onMetric: (metric: GymMetric) => void;
}

// How the results of an exercise change. Every number leads to its workout.
export default function ExerciseProgress(props: Props) {
  const { planner, id, units } = props;
  const today = useToday();
  const sets = setsByExercise(performedSets(planner)).get(id) ?? [];
  const isWeighed = sets.some(({ loadKg, isUnclear }) => !isUnclear && loadKg);
  const metric = props.metric ?? (isWeighed ? 'load' : 'reps');
  const results = resultsOf(sets, metric);
  const last = results.slice(-SHOWN);
  const names = new Map(planner.workouts.map((w) => [w.id, workoutTitle(w)]));

  const label = (value: number) => gymValueLabel(metric, value, units);
  const windows = [0, WEEKS].map((ago) => ({
    from: addDays(today, 1 - WEEKS - ago),
    to: addDays(today, -ago),
  }));
  const [now, before] = windows.map((range) => bestIn(results, range));
  const markOf = ({ mark, best }: GymResult) =>
    mark === 'first'
      ? 'Starting point'
      : mark === 'record' && best !== null
        ? `New record, ${label(best)} before`
        : mark === 'repeat'
          ? 'As much as the best'
          : '';
  const rows = [
    { name: 'Best so far', result: bestIn(results) },
    ...windows.map(({ from, to }, i) => ({
      name: `${i === 0 ? 'Last 4 weeks' : '4 weeks before'}, ${dayAndMonthShort(from)} – ${dayAndMonthShort(to)}`,
      result: i === 0 ? now : before,
    })),
  ];
  const difference = now && before ? now.value - before.value : null;

  return (
    <section className="exercise-progress" aria-label="Progress">
      <div className="card-top">
        <h3>Progress</h3>
        <Segment
          label="Compare by"
          options={GYM_METRICS}
          value={metric}
          onChange={props.onMetric}
        />
      </div>
      <p className="muted">{ABOUT[metric]}</p>
      {results.length === 0 ? (
        <p>
          {sets.every(({ isUnclear }) => isUnclear)
            ? 'Nothing to compare: it is not clear what the weights mean.'
            : 'No weights that can be compared. Look at the reps.'}
        </p>
      ) : (
        <>
          <ul className="exercise-rows exercise-best" aria-label="Best results">
            {rows.map(({ name, result }) => (
              <li key={name}>
                {result ? (
                  <Link to={pathTo.workout(result.workoutId)}>
                    <span>{name}</span>
                    <b>{label(result.value)}</b>
                    <span>
                      {resultNote(metric, result, units)}.{' '}
                      {fullDate(result.day)}
                    </span>
                  </Link>
                ) : (
                  <p>
                    <span>{name}</span>
                    <b>No results</b>
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="muted">
            {difference === null
              ? 'No comparison: one of the two periods has no results.'
              : difference === 0
                ? 'The same as in the 4 weeks before.'
                : `${label(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} than in the 4 weeks before.`}
          </p>
          {last.length > 1 && (
            <>
              <Columns
                label={`The last ${last.length} workouts with it, from ${label(Math.min(...last.map(({ value }) => value)))} to ${label(Math.max(...last.map(({ value }) => value)))}`}
                columns={last.map((result) => ({
                  id: result.workoutId,
                  name: dayAndMonthShort(result.day),
                  title: [fullDate(result.day), markOf(result)]
                    .filter(Boolean)
                    .join('. '),
                  value: result.value,
                  text: label(result.value),
                }))}
                scale={label}
              >
                <p>The last {last.length} workouts with it</p>
              </Columns>
              <details className="as-table">
                <summary>Show as a list</summary>
                <ul className="exercise-rows" aria-label="Results by workout">
                  {[...last].reverse().map((result) => (
                    <li key={result.workoutId}>
                      <Link to={pathTo.workout(result.workoutId)}>
                        <b>{label(result.value)}</b>
                        <span>
                          {[
                            fullDate(result.day),
                            names.get(result.workoutId),
                            resultNote(metric, result, units),
                            markOf(result),
                          ]
                            .filter(Boolean)
                            .join('. ')}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
        </>
      )}
    </section>
  );
}
