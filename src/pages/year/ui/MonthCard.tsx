import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { shareOf, type Planner } from '@/entities/planner/index.ts';
import {
  addDays,
  dayAndMonth,
  dayLink,
  monthName,
  toDay,
  WEEKDAY_LABELS,
  weekdayOf,
} from '@/shared/lib/index.ts';

interface Props {
  planner: Planner;
  year: number;
  month: number; // 0 = January
  today: string;
  selected: string;
  only: string | undefined;
}

export default function MonthCard(props: Props) {
  const { planner, year, month, today, selected, only } = props;
  const first = toDay(new Date(year, month, 1));
  const length = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length }, (_, i) => addDays(first, i));

  return (
    <section
      className="card month"
      data-current={days.includes(selected) || undefined}
    >
      <h2>{monthName(first)}</h2>
      <div>
        {WEEKDAY_LABELS.map((label) => (
          <small key={label}>{label}</small>
        ))}
        {days.map((day, i) => {
          const share = day <= today ? shareOf(planner, day, only) : null;
          const interview = day === planner.interview;
          const label = [
            dayAndMonth(day),
            share !== null && `${Math.round(share * 100)}% done`,
            interview && 'interview',
          ];
          return (
            <Link
              key={day}
              to={dayLink(day, today)}
              aria-label={label.filter(Boolean).join(', ')}
              data-today={day === today || undefined}
              data-interview={interview || undefined}
              data-dark={(share ?? 0) > 0.8 || undefined}
              data-workout={
                planner.workouts.some((w) => w.done && w.date === day) ||
                undefined
              }
              style={
                {
                  '--s': `${share === null ? 0 : 8 + share * 92}%`,
                  gridColumn: i === 0 ? weekdayOf(day) : undefined,
                } as CSSProperties
              }
            >
              {i + 1}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
