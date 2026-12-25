import { Link } from 'react-router';
import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  goalShare,
  percentOf,
  progressOf,
  type Goal,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, fullDate, monthName } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { minutesLabel, oneDigit, signed, type Fact } from '../model/facts.ts';
import { goalReports, type GoalReport } from '../model/goals.ts';
import { DataTable } from './charts.tsx';
import Facts from './Facts.tsx';
import type { GroupProps } from './props.ts';

// An amount in the units the goal is counted in: “2 steps”, “1.5 books”, “3 h”
function amountLabel(goal: Goal, amount: number, units: WeightUnit): string {
  const progress = progressOf(goal);
  switch (progress.kind) {
    case 'checklist':
    case 'roadmap':
      return `${oneDigit(amount)} ${amount === 1 ? 'step' : 'steps'}`;
    case 'numeric':
      return [oneDigit(amount), progress.unit].filter(Boolean).join(' ');
    case 'frequency':
      return `${oneDigit(amount)} ${progress.count === 'days' ? 'days' : 'times'}`;
    case 'duration':
      return minutesLabel(amount);
    case 'value':
      return progress.source === 'weight'
        ? weightLabel(amount, units)
        : [oneDigit(amount), progress.unit].filter(Boolean).join(' ');
    case 'milestone':
      return '–';
  }
}

function periodLabel({ goal, now, before }: GoalReport, units: WeightUnit) {
  const label = (amount: number | null) =>
    amount === null
      ? 'not enough data'
      : signed(amount, (size) => amountLabel(goal, size, units));
  return now === null ? label(now) : `${label(now)}, before: ${label(before)}`;
}

function forecastLabel(
  { goal, forecast, left }: GoalReport,
  units: WeightUnit,
) {
  if (progressOf(goal).kind === 'milestone')
    return 'One result has no pace to count by.';
  if (left === 0) return 'Nothing is left to do.';
  if (!forecast) return 'When it will be done: not enough data.';
  return `At this pace about ${fullDate(forecast.date)}: ${amountLabel(goal, left, units)} left, ${amountLabel(goal, forecast.pace, units)} a week over the last ${oneDigit(forecast.weeks)} weeks. A rough estimate.`;
}

export default function Goals(props: GroupProps) {
  const { planner, changes, since, times, period, filter, today, units } =
    props;
  const reports = goalReports(
    planner,
    changes,
    since,
    times,
    period,
    filter,
    today,
  );
  const label = (goal: Goal) => (amount: number) =>
    amountLabel(goal, amount, units);
  const goalRow = ({ goal }: GoalReport, note: string) => ({
    id: goal.id,
    day: null,
    title: goal.title,
    note,
    to: pathTo.goal(goal.id),
  });
  const known = reports.filter(({ now }) => now !== null);
  const moved = known.filter(({ advances }) => advances.length > 0);
  const judged = reports.filter(({ idle }) => idle !== 'unknown');
  const idle = judged.filter((report) => report.idle === true);

  const facts: Fact[] = [
    {
      id: 'moved',
      name: 'Goals that moved',
      value: known.length > 0 ? `${moved.length} of ${known.length}` : null,
      about: 'In this period',
      formula:
        'Active goals with a step, a record or counted time in the period. Steps are known only since the history of changes began.',
      rows: moved.map((report) =>
        goalRow(
          report,
          `${signed(report.now ?? 0, label(report.goal))} in the period`,
        ),
      ),
    },
    {
      id: 'idle',
      name: 'Nothing for 14 days',
      value: judged.length > 0 ? counted(idle.length, 'goal') : null,
      about: 'As of now',
      formula:
        'Active goals without a step, a record, counted time or a finished task in the last 14 days. It takes 14 days of history to tell.',
      rows: idle.map((report) => goalRow(report, 'Nothing for 14 days')),
    },
  ];
  const goalFacts = reports.map(({ goal, now, advances }): Fact => ({
    id: `goal:${goal.id}`,
    name: goal.title,
    value: now === null ? null : signed(now, label(goal)),
    formula:
      'What moved the goal in the period: finished steps, records, or what it counts by itself.',
    rows: advances.map(({ day, amount, title }, i) => ({
      id: `${day}-${i}`,
      day,
      title: title ?? signed(amount, label(goal)),
      note: title ? 'Step done' : 'Counted by the goal',
      to: pathTo.goal(goal.id),
    })),
  }));
  const months = reports[0]?.months ?? [];

  return (
    <>
      <Facts
        facts={facts}
        others={goalFacts}
        show={props.show}
        onShow={props.onShow}
      />
      <section className="card" aria-label="Active goals">
        <h2>Active goals</h2>
        {reports.length === 0 && (
          <p className="muted">
            {filter.project
              ? 'No active goal has this project.'
              : 'No active goals.'}
          </p>
        )}
        <ul className="goal-reports">
          {reports.map((report) => {
            const { goal, nearest } = report;
            const share = goalShare(planner, goal);
            return (
              <li
                key={goal.id}
                className="tinted"
                style={color(goal.color, share)}
              >
                <h3>
                  <Link to={pathTo.goal(goal.id)}>{goal.title}</Link>
                  <span>{percentOf(share)}%</span>
                </h3>
                <i />
                <p>In this period: {periodLabel(report, units)}</p>
                <p>
                  {nearest
                    ? `Next date: ${nearest.what}, ${fullDate(nearest.day)}${nearest.day < today ? ', passed' : ''}`
                    : 'No dates ahead'}
                </p>
                <p>{forecastLabel(report, units)}</p>
                {report.idle === true && (
                  <p className="goal-idle">Nothing for 14 days</p>
                )}
                <button
                  type="button"
                  className="add"
                  aria-label={`${goal.title}: entries, ${report.advances.length}`}
                  onClick={() => props.onShow(`goal:${goal.id}`)}
                >
                  <Icon name="file-text" />
                  Entries: {report.advances.length}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      {reports.length > 0 && (
        <section className="card" aria-label="By month">
          <h2>By month</h2>
          <DataTable
            label="Progress of goals by month"
            head={[
              'Goal',
              ...months.map(({ month }) => monthName(month).slice(0, 3)),
            ]}
            rows={reports.map(({ goal, months: own }) => [
              goal.title,
              ...own.map(({ amount }) =>
                amount === null
                  ? '–'
                  : amount === 0
                    ? '0'
                    : signed(amount, label(goal)),
              ),
            ])}
          />
          <p className="muted">
            The last six months, whatever the period is. A dash: the history of
            changes had not begun.
          </p>
        </section>
      )}
    </>
  );
}
