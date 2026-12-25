import {
  DIRECTION_IDS,
  DIRECTIONS,
  type Planner,
} from '@/entities/planner/index.ts';
import { isDay } from '@/shared/lib/index.ts';
import { WeekSwitch } from '@/shared/ui/index.ts';
import { PERIODS, shifted, type Period } from '../model/period.ts';
import type { Query } from '../model/query.ts';

interface Props {
  planner: Planner;
  query: Query;
  period: Period;
  today: string;
  onChange: (patch: Record<string, string | null>) => void;
}

// The period and the filters, one row above everything they apply to
export default function Tools(props: Props) {
  const { planner, query, period, today, onChange } = props;
  const isOwn = query.period === 'custom';
  const move = (by: 1 | -1) => {
    const { day, from, to } = shifted(period, by);
    onChange({ day, ...(isOwn && { from, to }) });
  };
  return (
    <section
      className="insights-tools"
      aria-label="Period and filters"
      data-noprint=""
    >
      <select
        className="field"
        aria-label="Period"
        value={query.period}
        onChange={({ target: { value } }) =>
          onChange({
            period: value,
            from: value === 'custom' ? period.from : null,
            to: value === 'custom' ? period.to : null,
          })
        }
      >
        {PERIODS.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      {isOwn && (
        <>
          <input
            type="date"
            aria-label="From"
            max={query.own.to}
            value={query.own.from}
            onChange={({ target: { value } }) => {
              if (isDay(value) && value <= query.own.to)
                onChange({ from: value, to: query.own.to });
            }}
          />
          <input
            type="date"
            aria-label="To"
            min={query.own.from}
            max={today}
            value={query.own.to}
            onChange={({ target: { value } }) => {
              if (isDay(value) && value >= query.own.from)
                onChange({ from: query.own.from, to: value });
            }}
          />
        </>
      )}
      <WeekSwitch
        label="Now"
        names={['Previous period', 'Next period']}
        nextDisabled={period.end >= today}
        onPrevious={() => move(-1)}
        onReset={() =>
          onChange({
            day: null,
            ...(isOwn && { period: null, from: null, to: null }),
          })
        }
        onNext={() => move(1)}
      />
      <select
        className="field"
        aria-label="Project"
        value={query.project ?? ''}
        onChange={(event) => onChange({ project: event.target.value || null })}
      >
        <option value="">All projects</option>
        {planner.projects.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <select
        className="field"
        aria-label="Direction"
        value={query.dir ?? ''}
        onChange={(event) => onChange({ dir: event.target.value || null })}
      >
        <option value="">All directions</option>
        {DIRECTION_IDS.map((id) => (
          <option key={id} value={id}>
            {DIRECTIONS[id].name}
          </option>
        ))}
      </select>
      {(query.project || query.dir) && (
        <button
          type="button"
          className="btn soft"
          onClick={() => onChange({ project: null, dir: null })}
        >
          Reset filters
        </button>
      )}
    </section>
  );
}
