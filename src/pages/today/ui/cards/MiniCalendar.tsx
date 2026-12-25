import { useState } from 'react';
import {
  fromDay,
  longDate,
  monthStart,
  monthTitle,
  monthWeeks,
  WEEKDAY_LABELS,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { CardProps } from './props.ts';

export default function MiniCalendar({ day, today, onOpen }: CardProps) {
  // Leafing lasts until another day is chosen.
  const [leafed, setLeafed] = useState({ day, month: monthStart(day) });
  const month = leafed.day === day ? leafed.month : monthStart(day);
  const leaf = (offset: number) =>
    setLeafed({ day, month: monthStart(month, offset) });
  return (
    <section className="card" aria-label="Mini calendar">
      <div className="card-top">
        <button
          type="button"
          className="icon-button"
          aria-label="Previous month"
          onClick={() => leaf(-1)}
        >
          <Icon name="chevron-left" />
        </button>
        <h2 aria-live="polite">{monthTitle(month)}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Next month"
          onClick={() => leaf(1)}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="mini-days">
        {WEEKDAY_LABELS.map((label) => (
          <small key={label} aria-hidden="true">
            {label}
          </small>
        ))}
        {monthWeeks(month)
          .flat()
          .map((d) => (
            <button
              type="button"
              key={d}
              aria-label={`${longDate(d)}${d === today ? ', today' : ''}`}
              aria-current={d === day ? 'date' : undefined}
              data-today={d === today || undefined}
              data-other={d.slice(0, 7) !== month.slice(0, 7) || undefined}
              onClick={() => onOpen(d)}
            >
              {fromDay(d).getDate()}
            </button>
          ))}
      </div>
    </section>
  );
}
