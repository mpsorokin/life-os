import { useLocation, useSearchParams, type Location } from 'react-router';
import { profileStore } from '@/entities/account/index.ts';
import { usePlanner, weighings, weightLine } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useReveal, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { PageHead, Segment } from '@/shared/ui/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import { WeightChart } from '@/widgets/weight-chart/index.ts';
import { PERIODS, rangeOf, readQuery, USUAL } from '../model/weight.ts';
import Measurements from './Measurements.tsx';
import WeightGoals from './WeightGoals.tsx';
import WeightNow from './WeightNow.tsx';
import './weight.css';

const FIELD = 'weight-field';

interface Choice {
  isChoice: boolean; // made on the page and not by a link
}

// The day and the period are in the address, so a reload keeps the day that is being
// corrected and nothing written for it lands on today.
export default function WeightPage() {
  const today = useToday();
  const planner = usePlanner(today);
  const { units } = useStoredValue(profileStore);
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation() as Location<Choice | null>;
  const { day, period } = readQuery(params, today);
  const range = rangeOf(period, today);

  // A link with a day moves the focus to the field. After a choice on the page it stays
  // where it is.
  useReveal(params.has('day') && !state?.isChoice ? FIELD : null, key);

  const choose = (name: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(name);
    else next.set(name, value);
    void setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
      state: { isChoice: true } satisfies Choice,
    });
  };
  const linkTo = (date: string) => {
    const next = new URLSearchParams(params);
    next.set('day', date);
    return `${PATHS.weight}?${next.toString()}`;
  };

  return (
    <>
      <PageHead title="Weight">
        <LifestyleTabs />
      </PageHead>
      <div className="weight">
        <div>
          <WeightNow
            fieldId={FIELD}
            planner={planner}
            units={units}
            day={day}
            today={today}
            onDay={(next) => choose('day', next === today ? null : next)}
          />
          <WeightGoals planner={planner} units={units} />
        </div>
        <div>
          <section className="card" aria-label="Chart">
            <Segment
              label="Period"
              options={PERIODS}
              value={period}
              onChange={(next) =>
                choose('period', next === USUAL ? null : next)
              }
            />
            {weighings(planner, range).length > 1 ? (
              <WeightChart points={weightLine(planner, range)} units={units} />
            ) : (
              <p className="muted">
                Not enough data for a chart: it takes two measurements in the
                period.
              </p>
            )}
          </section>
          <Measurements
            key={period}
            planner={planner}
            units={units}
            range={range}
            linkTo={linkTo}
          />
        </div>
      </div>
    </>
  );
}
