import { useState } from 'react';
import {
  addDays,
  fromDay,
  longDate,
  monthStart,
  monthTitle,
  mondayOf,
  WEEKDAY_LABELS,
} from '@/shared/lib/index.ts';
import { IconButton } from '@/shared/ui/index.ts';
import type { CardProps } from './props.ts';

export default function MiniCalendar(props: CardProps) {
  return <Month key={props.day} {...props} />;
}

// Browsing lasts until a day is chosen, even if we later revisit that date.
function Month({ day, today, onOpen }: CardProps) {
  const [month, setMonth] = useState(() => monthStart(day));
  const leaf = (offset: number) =>
    setMonth((current) => monthStart(current, offset));
  const first = mondayOf(month);
  // Six full weeks keep the cards below the calendar in place.
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  return (
    <section className="card" aria-label="Mini calendar">
      <div className="card-top">
        <IconButton
          icon="chevron-left"
          label="Previous month"
          onClick={() => leaf(-1)}
        />
        <h2 aria-live="polite">{monthTitle(month)}</h2>
        <IconButton
          icon="chevron-right"
          label="Next month"
          onClick={() => leaf(1)}
        />
      </div>
      <div className="mini-days">
        {WEEKDAY_LABELS.map((label) => (
          <small key={label} aria-hidden="true">
            {label}
          </small>
        ))}
        {days.map((d) => (
          <button
            type="button"
            key={d}
            aria-label={`${longDate(d)}${d === today ? ', today' : ''}`}
            aria-current={d === day ? 'date' : undefined}
            data-today={d === today || undefined}
            data-other={d.slice(0, 7) !== month.slice(0, 7) || undefined}
            onClick={() => {
              if (d === day) setMonth(monthStart(day));
              else onOpen(d);
            }}
          >
            {fromDay(d).getDate()}
          </button>
        ))}
      </div>
    </section>
  );
}
