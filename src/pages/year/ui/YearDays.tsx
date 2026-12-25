import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { fromDay, toDay, useNow } from '@/shared/lib/index.ts';
import { color, Icon, Segment } from '@/shared/ui/index.ts';
import MonthCard from './MonthCard.tsx';
import YearTabs from './YearTabs.tsx';

export default function YearDays() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const thisYear = fromDay(today).getFullYear();
  const [year, setYear] = useState(thisYear);
  const [only, setOnly] = useState<string | null>(null);
  const months = useRef<HTMLDivElement>(null);
  const habit = planner.habits.find((h) => h.id === only);

  // From the first year with entries to the next one
  const first = Math.min(
    thisYear,
    ...Object.keys(planner.marks).map((day) => fromDay(day).getFullYear()),
  );
  const years = Array.from(
    { length: thisYear + 2 - first },
    (_, i) => first + i,
  );

  // On a phone the months are stacked: scroll to the current one.
  useEffect(() => {
    if (window.matchMedia('(max-width: 640px)').matches)
      months.current
        ?.querySelector('[data-current]')
        ?.scrollIntoView({ block: 'center' });
  }, [year]);

  return (
    <>
      <div className="page-head">
        <h1 className="year-number">{year}</h1>
        <div className="head-actions">
          <YearTabs />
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
            onChange={setYear}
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
        The darker the day, the more is done. A dot marks a workout. Tap a day
        to open it, add tasks and mark habits.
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
            only={habit?.id}
          />
        ))}
      </div>
    </>
  );
}
