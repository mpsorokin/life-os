import { useId, useState } from 'react';
import { useLocation, useSearchParams, type Location } from 'react-router';
import { profileStore } from '@/entities/account/index.ts';
import { usePlanner, weighings, weightLine } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useReveal, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import { LifestyleDay, LifestyleHead } from '@/widgets/section-tabs/index.ts';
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
  const hintId = useId();
  // An incomplete or future date must never save a measurement to the previous day.
  const [draft, setDraft] = useState<{ day: string; text: string } | null>(
    null,
  );
  const wrong = draft?.day === day ? draft.text : null;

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
  const openDay = (next: string) => {
    setDraft(null);
    choose('day', next === today ? null : next);
  };
  const linkTo = (date: string) => {
    const next = new URLSearchParams(params);
    next.set('day', date);
    return `${PATHS.weight}?${next.toString()}`;
  };

  return (
    <>
      <LifestyleHead title="Weight">
        <LifestyleDay
          label="Day of weighing"
          day={day}
          today={today}
          onDay={openDay}
          validation={{
            wrong,
            hintId,
            onInvalid: (text) => setDraft({ day, text }),
          }}
        />
      </LifestyleHead>
      {wrong !== null && (
        <p className="weight-hint" id={hintId}>
          Choose a day up to today.
        </p>
      )}
      <section className="weight" aria-label="Weight">
        <WeightNow
          fieldId={FIELD}
          planner={planner}
          units={units}
          day={day}
          today={today}
          invalidDay={wrong !== null}
          onDay={openDay}
        />
        <div className="weight-target">
          <WeightGoals planner={planner} units={units} />
        </div>
        <div className="weight-history">
          <section className="card" aria-label="Chart">
            <h2>Weight trend</h2>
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
      </section>
    </>
  );
}
