import type { CSSProperties } from 'react';
import type { Planner } from '@/entities/planner/index.ts';
import { counted, WEEKDAY_LABELS, weekdayOf } from '@/shared/lib/index.ts';
import { AsTable } from '@/shared/ui/index.ts';
import { visitRows, visitsOf } from '../model/gym.ts';
import { rangeLabel, type Range } from '../model/period.ts';

const WITH_DATES = 42; // days: up to six weeks are drawn like a page of a calendar

// Days with a workout. A short period reads like a calendar, a long one has a column for
// a week. A filled day and a dot differ by shape, not only by colour.
export default function Visits(props: { planner: Planner; period: Range }) {
  const { planner, period } = props;
  const strips = visitsOf(planner, period);
  const isShort =
    strips.length === 1 && (strips[0]?.days.length ?? 0) <= WITH_DATES;
  const hasTwo = strips.some(({ days }) => days.some((d) => d.workouts > 1));
  return (
    <div className="visits">
      {strips.map(({ name, days }) => {
        const visited = days.filter(({ workouts }) => workouts > 0).length;
        const first = days[0];
        return (
          <div key={name}>
            {name && <h3>{name}</h3>}
            <div
              className="visits-days"
              data-short={isShort || undefined}
              role="img"
              aria-label={`${name ? `${name}: ` : ''}workouts on ${visited} of ${counted(days.length, 'day')}`}
              style={
                {
                  '--first': first ? weekdayOf(first.day) : 1,
                } as CSSProperties
              }
            >
              {isShort &&
                WEEKDAY_LABELS.map((label) => (
                  <small key={label}>{label}</small>
                ))}
              {days.map(({ day, workouts }) => (
                <i
                  key={day}
                  data-on={workouts > 0 || undefined}
                  data-more={workouts > 1 || undefined}
                >
                  {isShort && Number(day.slice(8))}
                </i>
              ))}
            </div>
          </div>
        );
      })}
      {!isShort && (
        <p className="muted">
          A column is a week from Monday to Sunday.
          {strips.length === 1 && ` ${rangeLabel(period)}.`}
        </p>
      )}
      {hasTwo && (
        <p className="muted">A dot: more than one workout that day.</p>
      )}
      <AsTable
        label="Workouts by weeks or months"
        head={['Period', 'Training days', 'Workouts']}
        rows={visitRows(planner, period).map(({ title, days, workouts }) => [
          title,
          days,
          workouts,
        ])}
      />
    </div>
  );
}
