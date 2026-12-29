import type { ReactNode } from 'react';
import { profileStore } from '@/entities/account/index.ts';
import {
  GYM_METRICS,
  type DayRange,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { DateRange } from '@/shared/ui/index.ts';
import { dashboardPeriod, PERIODS, recordedRange } from '../model/dashboard.ts';
import BodyWeight from './BodyWeight.tsx';
import ExerciseStats from './ExerciseStats.tsx';
import TrainingChart from './TrainingChart.tsx';
import UpNext from './UpNext.tsx';
import WeekGoal from './WeekGoal.tsx';
import './dashboard.css';

interface Props {
  planner: Planner;
  today: string;
  actions: ReactNode;
  journal: ReactNode;
  journalLink: string;
  onSkip: () => void;
  params: URLSearchParams;
  onChange: (patch: Record<string, string>) => void;
  linkTo: (id: string) => string;
}

export default function Dashboard({
  planner,
  today,
  actions,
  journal,
  journalLink,
  onSkip,
  params,
  onChange,
  linkTo,
}: Props) {
  const { units } = useStoredValue(profileStore);
  const { id: period, range } = dashboardPeriod(params, today);
  const recorded = recordedRange(planner, today);
  const own = (dates: DayRange) => onChange({ range: 'custom', ...dates });
  const metric =
    GYM_METRICS.find(([key]) => key === params.get('metric'))?.[0] ?? 'load';
  return (
    <div className="gym-dashboard">
      <UpNext
        planner={planner}
        today={today}
        actions={actions}
        onSkip={onSkip}
      />
      <div className="gym-work">
        <TrainingChart
          planner={planner}
          units={units}
          range={range}
          hasHistory={recorded !== null}
          period={
            <div className="gym-period">
              <select
                aria-label="Dashboard period"
                value={period}
                onChange={({ target: { value } }) =>
                  value === 'custom'
                    ? own(range)
                    : onChange({ range: value, from: '', to: '' })
                }
              >
                {PERIODS.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              {period === 'custom' && (
                <DateRange range={range} max={today} onChange={own} />
              )}
            </div>
          }
          chart={params.get('chart')}
          onChart={(chart) => onChange({ chart })}
          journalLink={journalLink}
          onShowAll={() => recorded && own(recorded)}
        />
        <ExerciseStats
          planner={planner}
          units={units}
          range={range}
          metric={metric}
          onMetric={(value) => onChange({ metric: value })}
          linkTo={linkTo}
        />
      </div>
      <div className="gym-side">
        <BodyWeight
          planner={planner}
          today={today}
          units={units}
          range={range}
        />
        <WeekGoal planner={planner} today={today} compact />
        {journal}
      </div>
    </div>
  );
}
