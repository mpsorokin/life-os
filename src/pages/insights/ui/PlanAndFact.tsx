import type { Planner } from '@/entities/planner/index.ts';
import { counted, fullDate } from '@/shared/lib/index.ts';
import { Bars, Legend } from '@/shared/ui/index.ts';
import { areaLook } from '../model/areas.ts';
import { minutesLabel, signed } from '../model/facts.ts';
import type { Comparison, PlanReport } from '../model/plan.ts';
import type { TimeReport } from '../model/time.ts';

interface Props {
  planner: Planner;
  plan: PlanReport;
  time: TimeReport;
  comparison: Comparison;
  since: string | null;
  onShow: (id: string) => void;
}

const list = (parts: (string | false)[]) => parts.filter(Boolean).join(' ');

// The rows matter more than the total: a project that took too long may hide
// another one that was forgotten.
export default function PlanAndFact(props: Props) {
  const { planner, plan, time, comparison, since, onShow } = props;
  const { rows, total } = comparison;
  const planName = plan.source === 'none' ? 'Current plan' : 'Plan';
  const guesses = plan.items.filter(({ guess }) => guess).length;
  const cells = (row: Comparison['total']) => {
    const isUnknown = row.actual === 0 && row.unknown > 0;
    return (
      <>
        <td>
          {minutesLabel(row.plan)}
          {row.later > 0 && (
            <small>+{minutesLabel(row.later)} added later</small>
          )}
        </td>
        <td>
          {isUnknown ? 'Not measured' : minutesLabel(row.actual)}
          {row.focus >= 1 && <small>{minutesLabel(row.focus)} of focus</small>}
        </td>
        <td>{isUnknown ? '–' : signed(row.actual - row.plan, minutesLabel)}</td>
      </>
    );
  };
  return (
    <section className="card" aria-label="Planned and actual time">
      <h2>Planned and actual time</h2>
      {time.clashes.length > 0 && (
        <div className="clashes" role="note">
          <p>
            <b>Some time is counted twice.</b> These entries overlap. Until you
            correct them the total is {minutesLabel(time.total - time.net)} too
            long, without that it is {minutesLabel(time.net)}.
          </p>
          <button
            type="button"
            className="btn soft"
            onClick={() => onShow('clashes')}
          >
            Overlapping entries: {time.clashes.length}
          </button>
        </div>
      )}
      {rows.length === 0 ? (
        <p className="muted">Nothing was planned or tracked in this period.</p>
      ) : (
        <>
          <Legend names={[planName, 'Actual']} />
          <Bars
            label="Planned and actual time by area"
            bars={rows.map(({ area, plan: planned, actual, unknown }) => ({
              id: area,
              ...areaLook(planner, area),
              plan: planned,
              planText: minutesLabel(planned),
              value: actual,
              text:
                actual === 0 && unknown > 0
                  ? 'Not measured'
                  : minutesLabel(actual),
            }))}
          />
          <div
            className="data-table"
            role="region"
            aria-label="Planned and actual time, table"
            tabIndex={0}
          >
            <table className="plan-table">
              <thead>
                <tr>
                  <th scope="col">Area</th>
                  <th scope="col">{planName}</th>
                  <th scope="col">Actual</th>
                  <th scope="col">Difference</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.area}>
                    <th scope="row">
                      <button
                        type="button"
                        onClick={() => onShow(`area:${row.area}`)}
                      >
                        {areaLook(planner, row.area).name}
                      </button>
                    </th>
                    {cells(row)}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  {cells(total)}
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="muted">
            {list([
              plan.source === 'none'
                ? 'The history does not reach the start of this period, so this is the plan as it is now.'
                : 'The plan is what stood there when each week began, or right after a weekly review on its Monday. What was added later stands apart and is not in the difference.',
              plan.source === 'part' &&
                since !== null &&
                `Weeks that began before ${fullDate(since)} have only their current plan.`,
              guesses > 0 &&
                `No estimate, so an hour is taken for each: ${counted(guesses, 'task')}.`,
              total.unknown > 0 &&
                `Nobody measured them, so they are not counted: ${counted(total.unknown, 'workout')}.`,
              plan.lost > 0 &&
                `Left out, as their estimate was never recorded: ${counted(plan.lost, 'deleted task')}.`,
            ])}
          </p>
          {time.running && (
            <p className="muted">
              A timer is running now. It will count once it is stopped.
            </p>
          )}
        </>
      )}
    </section>
  );
}
