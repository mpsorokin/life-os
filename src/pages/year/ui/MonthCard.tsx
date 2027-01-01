import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import {
  habitShareOf,
  milestonesOn,
  shareOf,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  dayAndMonth,
  monthName,
  pad2,
  WEEKDAY_LABELS,
  weekdayOf,
} from '@/shared/lib/index.ts';

interface Props {
  planner: Planner;
  year: number;
  month: number; // 0 = January
  today: string;
  selected: string;
  only: Habit | undefined;
}

export default function MonthCard(props: Props) {
  const { planner, year, month, today, selected, only } = props;
  const first = `${year}-${pad2(month + 1)}-01`;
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
          const share =
            day > today
              ? null
              : only
                ? habitShareOf(planner, only, day)
                : shareOf(planner, day);
          const events = [
            ...planner.countdowns.filter((c) => c.date === day),
            ...milestonesOn(planner, day).map(({ milestone }) => milestone),
          ];
          const label = [
            dayAndMonth(day),
            share !== null && `${Math.round(share * 100)}% done`,
            ...events.map((event) => event.title),
          ];
          return (
            <Link
              key={day}
              to={pathTo.day(day, today)}
              title={label.filter(Boolean).join(', ')}
              aria-label={label.filter(Boolean).join(', ')}
              data-today={day === today || undefined}
              data-event={events.length > 0 || undefined}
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
              <span>{i + 1}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
