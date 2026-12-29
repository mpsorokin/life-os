import { Link } from 'react-router';
import { formatLoad, type WeightUnit } from '@/entities/account/index.ts';
import type { ReactNode } from 'react';
import type { DayRange, Planner } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import {
  counted,
  fullDateShort,
  dayAndMonthShort,
  monthTitle,
} from '@/shared/lib/index.ts';
import { AsTable, Columns, Icon } from '@/shared/ui/index.ts';
import { periodLabel, trainingStats } from '../model/dashboard.ts';

const METRICS = [
  ['workouts', 'Workouts'],
  ['sets', 'Sets'],
  ['reps', 'Reps'],
  ['volumeKg', 'Volume'],
] as const;
type Metric = (typeof METRICS)[number][0];
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

interface Props {
  planner: Planner;
  range: DayRange;
  units: WeightUnit;
  hasHistory: boolean;
  period: ReactNode; // chosen here for the other cards too
  chart: string | null;
  onChart: (chart: string) => void;
  journalLink: string;
  onShowAll: () => void;
}

export default function TrainingChart({
  planner,
  range,
  units,
  hasHistory,
  period,
  chart,
  onChart,
  journalLink,
  onShowAll,
}: Props) {
  const { totals, buckets, interval } = trainingStats(planner, range);
  const [metric, name] =
    METRICS.find(([id]) => id === chart && totals[id] !== null) ?? METRICS[0];
  const format = (id: Metric, value: number | null) =>
    value === null
      ? '—'
      : id === 'volumeKg'
        ? `${number.format(Number(formatLoad(value, units)))} ${units}`
        : number.format(value);
  const scale = (value: number) => format(metric, value);
  const { from, to } = range;
  const report = `${PATHS.insights}?group=lifestyle&period=custom&from=${from}&to=${to}&metric=load`;
  return (
    <section className="card gym-activity" aria-label="Training overview">
      <div className="card-top">
        <h2>Training overview</h2>
        {period}
      </div>
      {totals.workouts ? (
        <>
          <div className="gym-stats" role="group" aria-label="Chart metric">
            {METRICS.map(([id, label]) => (
              <button
                type="button"
                key={id}
                disabled={totals[id] === null}
                aria-pressed={metric === id}
                onClick={() => onChart(id === 'workouts' ? '' : id)}
              >
                <span>{label}</span>
                <b>{format(id, totals[id])}</b>
              </button>
            ))}
          </div>
          <Columns
            key={metric + from + to}
            label={`${name} by ${interval}`}
            scale={scale}
            columns={buckets.map((bucket) => ({
              id: bucket.from,
              title: bucket.title,
              name: bucket.name,
              value: bucket[metric] ?? 0,
              text:
                bucket[metric] === null
                  ? 'No recorded load'
                  : metric === 'volumeKg'
                    ? scale(bucket.volumeKg ?? 0)
                    : counted(bucket[metric], name.slice(0, -1).toLowerCase()),
            }))}
          >
            <p>
              {name} by {interval} · {periodLabel(range)}
            </p>
          </Columns>
          {metric === 'volumeKg' && (
            <p className="muted">
              Reps × load for {counted(totals.weighed, 'set')} with a known
              weight.
            </p>
          )}
          <div className="gym-chart-links">
            <Link className="add" to={journalLink}>
              Show {counted(totals.workouts, 'workout')}{' '}
              <Icon name="chevron-right" />
            </Link>
            <AsTable
              label="Training totals by period"
              head={['Period', 'Days trained', name]}
              rows={buckets.map((bucket) => [
                interval === 'month'
                  ? monthTitle(bucket.from)
                  : bucket.from === bucket.to
                    ? fullDateShort(bucket.from)
                    : `${dayAndMonthShort(bucket.from)} – ${fullDateShort(bucket.to)}`,
                bucket.days,
                format(metric, bucket[metric]),
              ])}
            />
          </div>
        </>
      ) : (
        <>
          <p className="muted">
            {hasHistory
              ? 'No completed workouts in this period.'
              : 'Finish a workout or import your history to see training trends.'}
          </p>
          {hasHistory && planner.workouts.some((w) => w.done) ? (
            <button type="button" className="add" onClick={onShowAll}>
              Show all time
            </button>
          ) : (
            <p className="muted">
              Import a JSON file in My account → Data and backup → Gym history.
            </p>
          )}
        </>
      )}
      <Link className="add" to={report}>
        Insights <Icon name="arrow-right" />
      </Link>
    </section>
  );
}
