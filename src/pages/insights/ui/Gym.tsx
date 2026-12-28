import { Link } from 'react-router';
import { loadLabel } from '@/entities/account/index.ts';
import {
  GYM_METRICS,
  MUSCLES,
  type GymMetric,
  type GymResult,
} from '@/entities/planner/index.ts';
import { gymValueLabel, resultNote } from '@/features/pick-exercise/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, dayAndMonthShort } from '@/shared/lib/index.ts';
import { Bars, DataTable, Icon, Segment } from '@/shared/ui/index.ts';
import { signed, type Fact } from '../model/facts.ts';
import { gymReport, type ExerciseRow } from '../model/gym.ts';
import { rangeLabel } from '../model/period.ts';
import type { GroupProps } from './props.ts';
import Records from './Records.tsx';
import Visits from './Visits.tsx';

const NONE = 'No comparison';
const RECORDS = 'records'; // its list in the address

const ABOUT: Record<GymMetric, string> = {
  reps: 'the most reps in a set, whatever the weight was',
  load: 'the heaviest set, as it was entered',
  volume: 'reps × weight, the most in one workout',
};

// Workouts of the period, everything next to the period before
export default function Gym(props: GroupProps) {
  const { planner, period, units, metric } = props;
  const report = gymReport(planner, period, metric);
  const { now, before, exercises, muscles } = report;
  const kilos = (kg: number) => loadLabel(kg, units);
  const value = (n: number) => gymValueLabel(metric, n, units);
  // “+2 reps” would need another word for one, the head of the table says it.
  const size = (n: number) => (metric === 'reps' ? String(n) : kilos(n));

  const compared = (
    name: string,
    current: number | null,
    then: number | null | undefined,
    label: (n: number) => string = String,
  ): [string, ...string[]] => [
    name,
    current === null ? '–' : label(current),
    then === null || then === undefined ? '–' : label(then),
    current === null || then === null || then === undefined
      ? NONE
      : signed(current - then, label),
  ];

  const recordFact: Fact = {
    id: RECORDS,
    name: 'Personal records',
    value: null,
    formula: `Compared by ${ABOUT[metric]}. A record is more than on all the days before it. The first result is where an exercise starts from, and as much as before is no record.`,
    rows: exercises.flatMap(({ id, name, records }) =>
      records.map((result) => ({
        id: `${id}/${result.workoutId}`,
        day: result.day,
        title: `${name}: ${value(result.value)}`,
        note: `${resultNote(metric, result, units)}. ${value(result.best ?? 0)} before`,
        to: pathTo.workout(result.workoutId),
      })),
    ),
  };

  const result = (found: GymResult) => (
    <Link to={pathTo.workout(found.workoutId)}>
      {value(found.value)}
      <small>
        <span>{dayAndMonthShort(found.day)}.</span>{' '}
        <span>{resultNote(metric, found, units)}</span>
      </small>
    </Link>
  );
  const nothing = ({ reps }: ExerciseRow) =>
    reps ? (
      <Link to={pathTo.workout(reps.workoutId)}>
        No weight
        <small>
          <span>{dayAndMonthShort(reps.day)}.</span>{' '}
          <span>{counted(reps.value, 'rep')}</span>
        </small>
      </Link>
    ) : (
      'Not clear'
    );

  return (
    <>
      <section className="card" aria-label="Workouts">
        <h2>Workouts</h2>
        <div className="gym-totals">
          <DataTable
            label="Workouts of the two periods"
            head={['', 'This period', 'Before', 'Change']}
            rows={[
              compared('Training days', now.days, before?.days),
              compared('Workouts', now.workouts, before?.workouts),
              compared('Sets', now.sets, before?.sets),
              compared('Volume', now.volumeKg, before?.volumeKg, kilos),
            ]}
          />
        </div>
        <p className="muted">
          Before is {rangeLabel(period.before)}
          {before ? '' : ', without a workout'}. The volume is reps × weight of{' '}
          {counted(now.weighed, 'set')} with a known weight.
        </p>
        <Visits planner={planner} period={period} />
      </section>
      <section className="card" aria-label="Exercises">
        <div className="card-top gym-metric">
          <h2>Exercises</h2>
          <Segment
            label="Compare by"
            options={GYM_METRICS}
            value={metric}
            onChange={props.onMetric}
          />
        </div>
        <p className="muted">Compared by {ABOUT[metric]}.</p>
        {exercises.length === 0 ? (
          <p className="muted">No sets in this period.</p>
        ) : (
          <>
            <button
              type="button"
              className="add"
              onClick={() => props.onShow(RECORDS)}
            >
              <Icon name="file-text" />
              Personal records: {recordFact.rows.length}
            </button>
            <div
              className="data-table gym-exercises"
              role="region"
              aria-label="Best results of the two periods"
              tabIndex={0}
            >
              <table className="number-table">
                <thead>
                  <tr>
                    <th scope="col">Exercise</th>
                    <th scope="col">Best</th>
                    <th scope="col">Before</th>
                    <th scope="col">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((row) => (
                    <tr key={row.id}>
                      <th scope="row">
                        <Link to={pathTo.exercise(row.id)}>{row.name}</Link>
                      </th>
                      <td>{row.now ? result(row.now) : nothing(row)}</td>
                      <td>{row.before ? result(row.before) : '–'}</td>
                      <td>
                        {row.now && row.before
                          ? signed(row.now.value - row.before.value, size)
                          : NONE}
                        {row.records.length > 0 && <small>New record</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
      {muscles.length > 0 && (
        <section className="card" aria-label="Muscle groups">
          <h2>Muscle groups</h2>
          <Bars
            label="Sets by the main muscle group"
            bars={muscles.map(({ muscle, now: sets, before: then }) => ({
              id: muscle ?? 'none',
              name: muscle ? MUSCLES[muscle] : 'No group',
              color: muscle ? undefined : 'var(--ring)',
              value: sets,
              text: counted(sets, 'set'),
              note: [
                before ? `${signed(sets - then)}, ${then} before` : NONE,
                !muscle && 'The group is chosen on the page of an exercise',
              ]
                .filter(Boolean)
                .join('. '),
            }))}
          />
          <p className="muted">
            Every done set counts once, for the main group of its exercise.
          </p>
        </section>
      )}
      {props.show === RECORDS && (
        <Records fact={recordFact} onClose={() => props.onShow(null)} />
      )}
    </>
  );
}
