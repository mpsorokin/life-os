import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { dateInMonth, fromDay, useDayParam } from '@/shared/lib/index.ts';
import { color, Icon, Segment } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';
import MonthCard from './MonthCard.tsx';
import './year.css';

// The year of the selected day. Another year keeps its month and date.
export default function YearPage() {
  const { today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const thisYear = fromDay(today).getFullYear();
  const year = fromDay(day).getFullYear();
  const [only, setOnly] = useState<string | null>(null);
  const months = useRef<HTMLDivElement>(null);
  const habit = planner.habits.find((h) => h.id === only);

  // From the first year with entries to the next one, and the selected one
  const first = Math.min(
    thisYear,
    ...Object.keys(planner.marks).map((day) => fromDay(day).getFullYear()),
  );
  const years = [
    ...new Set([
      ...Array.from({ length: thisYear + 2 - first }, (_, i) => first + i),
      year,
    ]),
  ].sort((a, b) => a - b);
  const openYear = (next: number) => {
    const month = `${next}-${day.slice(5, 7)}-01`;
    openDay(dateInMonth(month, fromDay(day).getDate()));
  };

  // On a phone the months are stacked: scroll to the selected one.
  useEffect(() => {
    if (window.matchMedia('(max-width: 640px)').matches)
      months.current
        ?.querySelector('[data-current]')
        ?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <>
      <div className="page-head">
        <h1 className="year-number">{year}</h1>
        <div className="head-actions">
          <PlannerTabs planner={planner} />
          <button
            type="button"
            className="btn soft"
            onClick={() => newTask(today)}
          >
            Add a task
          </button>
          <Segment
            label="Year"
            options={years.map((y) => [y, String(y)] as const)}
            value={year}
            onChange={openYear}
          />
        </div>
      </div>
      <div className="chips" role="group" aria-label="What to show">
        <button
          type="button"
          aria-pressed={!habit}
          onClick={() => setOnly(null)}
        >
          {!habit && <Icon name="check" />}
          Whole day
        </button>
        {planner.habits.map((h) => (
          <button
            type="button"
            key={h.id}
            className="tinted"
            style={color(h.color)}
            aria-pressed={h.id === habit?.id}
            onClick={() => setOnly(h.id)}
          >
            <i className="dot" />
            {h.name}
          </button>
        ))}
      </div>
      <p className="muted year-tip">
        The darker the day, the more is done. A dot marks a workout, green is a
        day of a countdown. Tap a day to open it, add tasks and mark habits.
      </p>
      <div
        ref={months}
        className="year tinted"
        style={color(habit?.color ?? 'var(--accent)')}
      >
        {Array.from({ length: 12 }, (_, month) => (
          <MonthCard
            key={month}
            planner={planner}
            year={year}
            month={month}
            today={today}
            selected={day}
            only={habit?.id}
          />
        ))}
      </div>
    </>
  );
}
