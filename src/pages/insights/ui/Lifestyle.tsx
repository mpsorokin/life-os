import { weightLabel } from '@/entities/account/index.ts';
import { bestSet, percentOf } from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { against, pointsLabel, signed, type Fact } from '../model/facts.ts';
import {
  bestSets,
  fourWeeks,
  habitRows,
  habitsShare,
  meanWeight,
  weightLine,
  weightsIn,
  workoutDays,
} from '../model/lifestyle.ts';
import { isIn, rangeLabel } from '../model/period.ts';
import { AsTable, Bars, DataTable } from './charts.tsx';
import Facts from './Facts.tsx';
import WeightChart from './WeightChart.tsx';
import type { GroupProps } from './props.ts';

const share = (value: number) => `${percentOf(value)}%`;

export default function Lifestyle(props: GroupProps) {
  const { planner, period, filter, units, today } = props;
  const { before } = period;
  const kilos = (kg: number) => weightLabel(kg, units);
  const workouts = planner.workouts.filter(
    ({ done, date }) => done && isIn(period, date),
  );
  const weights = weightsIn(planner, period);
  const mean = meanWeight(planner, period);
  const habits = habitRows(planner, period);
  const marked = habitsShare(habits);
  const markedBefore = habitsShare(habitRows(planner, before));
  // Before the first workout there is nothing to compare with.
  const hadWorkouts = planner.workouts.some(
    ({ done, date }) => done && date <= before.to,
  );
  const weeks = fourWeeks(planner, period.to);
  const sets = bestSets(planner, period.to);

  const facts: Fact[] = [
    {
      id: 'workouts',
      name: 'Days with a workout',
      value: planner.workouts.some(({ done }) => done)
        ? String(workoutDays(planner, period))
        : null,
      none: 'No workouts yet',
      about: `${against(workoutDays(planner, period), hadWorkouts ? workoutDays(planner, before) : null)}. The goal is ${planner.workoutGoal} a week`,
      formula:
        'Days of the period with a finished workout. Two on one day count once.',
      rows: workouts.map(({ id, date, name, items, minutes }) => ({
        id,
        day: date,
        title: name,
        note: [
          minutes ? `${minutes} min` : 'length not known',
          ...items.map((item) =>
            [item.exercise, bestSet(item) || null].filter(Boolean).join(' '),
          ),
        ].join(', '),
        to: pathTo.workout(id),
      })),
    },
    {
      id: 'weight',
      name: 'Average weight',
      value: mean === null ? null : kilos(mean),
      none: 'No measurements',
      about: [
        weights.length > 0 && counted(weights.length, 'measurement'),
        against(mean, meanWeight(planner, before), kilos),
      ]
        .filter(Boolean)
        .join('. '),
      formula:
        'The sum of the measurements of the period over their number. Days without one are left out.',
      rows: weights.map(({ day, kg }) => ({
        id: day,
        day,
        title: kilos(kg),
        note: 'Measured',
        to: PATHS.weight,
      })),
    },
    {
      id: 'habits',
      name: 'Habits',
      value: marked === null ? null : share(marked),
      none: 'None planned',
      about: against(marked, markedBefore, share, pointsLabel),
      formula:
        'What was done out of what was planned for the days of the period. A habit done in part adds its share. Days without the habit and days ahead do not count.',
      rows: habits.map(({ id, name, done, total }) => ({
        id,
        day: null,
        title: name,
        note: `${Number(done.toFixed(1))} of ${counted(total, 'day')}`,
        to: PATHS.habits,
      })),
    },
  ];

  return (
    <>
      {(filter.project || filter.dir) && (
        <p className="muted">The filters do not change this group.</p>
      )}
      <Facts facts={facts} show={props.show} onShow={props.onShow} />
      <section className="card" aria-label="Weight">
        <h2>Weight</h2>
        {weights.length < 2 ? (
          <p className="muted">Not enough data: it takes two measurements.</p>
        ) : (
          <>
            <WeightChart points={weightLine(planner, period)} units={units} />
            <AsTable
              label="Weight, table"
              head={['Day', 'Measured', '7-day average']}
              rows={weightLine(planner, period)
                .filter(({ kg }) => kg !== undefined)
                .map(({ day, kg, average }) => [
                  rangeLabel({ from: day, to: day }),
                  kilos(kg ?? 0),
                  average === null ? '–' : kilos(average),
                ])}
            />
          </>
        )}
      </section>
      {habits.length > 0 && (
        <section className="card" aria-label="Habits one by one">
          <h2>Habits one by one</h2>
          <Bars
            label="Share of each habit"
            bars={habits.map(({ id, name, color, done, total }) => ({
              id,
              name,
              color,
              value: done / total,
              text: `${share(done / total)}, ${counted(total, 'day')}`,
            }))}
          />
        </section>
      )}
      <section className="card" aria-label="Four weeks">
        <h2>Four weeks</h2>
        <DataTable
          label="The last four weeks of the period"
          head={['Week', 'Workouts', 'Weight', 'Habits']}
          rows={weeks.map((week) => [
            rangeLabel(week),
            week.workouts,
            week.weight === null ? '–' : kilos(week.weight),
            week.habits === null ? '–' : share(week.habits),
          ])}
        />
        {period.to === today && (
          <p className="muted">The first one is not over yet.</p>
        )}
      </section>
      <section className="card" aria-label="Best sets">
        <h2>Best sets</h2>
        {sets.length === 0 ? (
          <p className="muted">No workouts in the last four weeks.</p>
        ) : (
          <DataTable
            label="The most reps in a set"
            head={['Exercise', '4 weeks', 'Before', 'Change']}
            rows={sets.map(({ exercise, now, before: then }) => [
              exercise,
              now,
              then ?? '–',
              then === null ? '–' : signed(now - then),
            ])}
          />
        )}
        <p className="muted">
          The last four weeks of the period and the four before them, in reps,
          whatever the weight was.
        </p>
      </section>
    </>
  );
}
