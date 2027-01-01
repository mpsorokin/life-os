import { Link } from 'react-router';
import { weightLabel } from '@/entities/account/index.ts';
import {
  bestSet,
  habitColor,
  percentOf,
  weighings,
  weightLine,
} from '@/entities/planner/index.ts';
import { periodWords } from '@/features/edit-habit/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { AsTable, Bars, DataTable } from '@/shared/ui/index.ts';
import { WeightChart } from '@/widgets/weight-chart/index.ts';
import { fits } from '../model/areas.ts';
import { against, pointsLabel, type Fact } from '../model/facts.ts';
import {
  fourWeeks,
  habitRows,
  habitsShare,
  meanWeight,
  workoutDays,
} from '../model/lifestyle.ts';
import { isIn, rangeLabel } from '../model/period.ts';
import Facts from './Facts.tsx';
import Gym from './Gym.tsx';
import type { GroupProps } from './props.ts';

const share = (value: number) => `${percentOf(value)}%`;

export default function Lifestyle(props: GroupProps) {
  const { planner, period, filter, units, today } = props;
  const { before } = period;
  const hasGym = fits(filter, { dir: 'gym' });
  const kilos = (kg: number) => weightLabel(kg, units);
  const workouts = planner.workouts.filter(
    ({ done, date }) => done && isIn(period, date),
  );
  const weights = weighings(planner, period);
  const mean = meanWeight(planner, period);
  const habits = habitRows(planner, period, today);
  const habitsBefore = habitRows(planner, before, today);
  const marked = habitsShare(habits, 'fixed');
  const kept = habitsShare(habits, 'weekly');
  const fixed = habits.filter((habit) => habit.fixed.total > 0);
  // A habit may have changed from one kind to the other. One that was only done on days
  // that did not ask for it stands here as well.
  const weekly = habits.filter(
    (habit) =>
      habit.weekly.weeks > 0 ||
      habit.current !== null ||
      habit.fixed.total === 0,
  );
  const linkTo = (id: string) => pathTo.habit(id, period.to);
  const daysBefore = workoutDays(planner, before);
  const weeks = fourWeeks(planner, period.to);
  const hasWeekly = weeks.some((week) => week.weekly.total > 0);

  const facts: Fact[] = [
    {
      id: 'workouts',
      name: 'Days with a workout',
      value: planner.workouts.some(({ done }) => done)
        ? String(workoutDays(planner, period))
        : null,
      none: 'No workouts yet',
      about: `${daysBefore > 0 ? against(workoutDays(planner, period), daysBefore) : 'No comparison'}. The goal is ${planner.workoutGoal} a week`,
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
        to: pathTo.weight(day),
      })),
    },
    {
      id: 'habits',
      name: 'Habits of set days',
      value: marked === null ? null : share(marked),
      none: 'None planned',
      about: against(
        marked,
        habitsShare(habitsBefore, 'fixed'),
        share,
        pointsLabel,
      ),
      formula:
        'What was done out of what was planned for the days of the period. A habit done in part adds its share. Days without the habit and days ahead do not count.',
      rows: fixed.map((habit) => ({
        id: habit.id,
        day: null,
        title: habit.name,
        note: periodWords(habit),
        to: linkTo(habit.id),
      })),
    },
    ...(weekly.length > 0
      ? [
          {
            id: 'weekly-habits',
            name: 'Habits of any days',
            value: kept === null ? null : share(kept),
            none: 'No whole weeks yet',
            about: against(
              kept,
              habitsShare(habitsBefore, 'weekly'),
              share,
              pointsLabel,
            ),
            formula:
              'Days done out of the goals of the whole weeks inside the period. Extra days of one week do not make up for another. The week that goes on and weeks of a pause do not count.',
            rows: weekly.map((habit) => ({
              id: habit.id,
              day: null,
              title: habit.name,
              note: `${counted(habit.days, 'day')} done. ${periodWords(habit)}`,
              to: linkTo(habit.id),
            })),
          },
        ]
      : []),
  ];

  return (
    <>
      {(filter.project || filter.dir) && (
        <p className="muted">
          {hasGym ? '' : 'Workouts belong to Gym and to no project. '}
          The filters do not change weight, habits and the last four weeks.
        </p>
      )}
      <Facts
        facts={facts.filter(({ id }) => hasGym || id !== 'workouts')}
        show={props.show}
        onShow={props.onShow}
      />
      {hasGym && <Gym {...props} />}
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
      {fixed.length > 0 && (
        <section className="card" aria-label="Habits of set days one by one">
          <h2>Habits of set days</h2>
          <Bars
            label="Share of each habit"
            bars={fixed.map(({ id, name, color, fixed: { done, total } }) => ({
              id,
              name,
              color: habitColor(color),
              value: done / total,
              text: `${share(done / total)}, ${counted(total, 'day')}`,
            }))}
          />
        </section>
      )}
      {weekly.length > 0 && (
        <section
          className="card habit-goals"
          aria-label="Habits of any days one by one"
        >
          <h2>Habits of any days</h2>
          <DataTable
            label="Habits with a goal of the week"
            head={['Habit', 'Days', 'Whole weeks', 'This week']}
            rows={weekly.map(({ id, name, days, weekly: whole, current }) => [
              name,
              <Link
                key={id}
                to={linkTo(id)}
                aria-label={`${name}: ${counted(days, 'day')}`}
              >
                {days}
              </Link>,
              whole.weeks > 0
                ? `${whole.done} of ${whole.total}, ${share(whole.done / whole.total)}`
                : '–',
              current ? `${current.done} of ${current.goal ?? 0}` : '–',
            ])}
          />
        </section>
      )}
      <section className="card" aria-label="Four weeks">
        <h2>Four weeks</h2>
        <DataTable
          label="The last four weeks of the period"
          head={[
            ...['Week', 'Workouts', 'Weight', 'Habits'],
            ...(hasWeekly ? ['Any days'] : []),
          ]}
          rows={weeks.map((week) => [
            rangeLabel(week),
            week.workouts,
            week.weight === null ? '–' : kilos(week.weight),
            week.habits === null ? '–' : share(week.habits),
            ...(hasWeekly
              ? [
                  week.weekly.total > 0
                    ? `${week.weekly.done} of ${week.weekly.total}`
                    : '–',
                ]
              : []),
          ])}
        />
        {period.to === today && (
          <p className="muted">The first one is not over yet.</p>
        )}
      </section>
    </>
  );
}
