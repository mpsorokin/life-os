import { useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  habitColor,
  habitDates,
  isArchived,
  usePlanner,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import {
  dateInMonth,
  fromDay,
  monthName,
  pad2,
  useDayParam,
} from '@/shared/lib/index.ts';
import { color, Icon, WeekSwitch, Segment } from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import MonthCard from './MonthCard.tsx';
import './year.css';

const HABIT = 'habit';

// The year of the selected day. Another year keeps its month and date, and the habit
// that is shown.
export default function YearPage() {
  const { today, day, openDay } = useDayParam(HABIT);
  const [params, setParams] = useSearchParams();
  const planner = usePlanner(today);
  const thisYear = fromDay(today).getFullYear();
  const year = fromDay(day).getFullYear();
  const [detailed, setDetailed] = useState(false);
  const months = useRef<HTMLDivElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const habit = planner.habits.find((h) => h.id === params.get(HABIT));
  const setOnly = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id === null) next.delete(HABIT);
    else next.set(HABIT, id);
    void setParams(next, { replace: true, preventScrollReset: true });
  };

  // From the first year with entries to the next one, and the selected one
  const first = Math.min(
    thisYear,
    ...planner.habits.flatMap((h) =>
      habitDates(planner, h)
        .slice(0, 1)
        .map((one) => fromDay(one).getFullYear()),
    ),
    ...Object.keys(planner.marks).map((one) => fromDay(one).getFullYear()),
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

  // Keep the selected year visible without scrolling the calendar itself.
  useLayoutEffect(() => {
    const strip = options.current;
    const selected = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && selected)
      strip.scrollLeft =
        selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
  }, [year, first]);

  return (
    <>
      <PlannerHead
        title={String(year)}
        planner={planner}
        action={
          <button type="button" className="btn" onClick={() => newTask(day)}>
            Add a task
          </button>
        }
      >
        <WeekSwitch
          names={['Previous year', 'Next year']}
          label="This year"
          onPrevious={() => openYear(year - 1)}
          onReset={() => openDay(today)}
          onNext={() => openYear(year + 1)}
        />
        <div className="year-options" ref={options}>
          <Segment
            label="Year"
            options={years.map((y) => [y, String(y)] as const)}
            value={year}
            onChange={openYear}
          />
        </div>
      </PlannerHead>
      <div className="year-filters">
        <div className="chips" role="group" aria-label="What to show">
          <button
            type="button"
            aria-pressed={!habit}
            onClick={() => setOnly(null)}
          >
            {!habit && <Icon name="check" />}
            Whole day
          </button>
          {planner.habits
            .filter((h) => h === habit || !isArchived(h, today))
            .map((h) => (
              <button
                type="button"
                key={h.id}
                className="tinted"
                style={color(habitColor(h.color))}
                aria-pressed={h.id === habit?.id}
                onClick={() => setOnly(h.id)}
              >
                <i className="dot" />
                {h.name}
                {isArchived(h, today) && ' (archived)'}
              </button>
            ))}
        </div>
        <button
          type="button"
          className="btn soft"
          aria-pressed={detailed}
          onClick={() => setDetailed(!detailed)}
        >
          {detailed ? 'Show heatmap' : 'Show dates'}
        </button>
      </div>
      <p className="muted year-tip">
        Stronger colour means more is done. A dot marks a workout. Green marks a
        countdown or milestone. Tap a day to open it, add tasks and mark habits.
      </p>
      <nav className="year-index" data-expanded={detailed} aria-label="Months">
        {Array.from({ length: 12 }, (_, month) => {
          const first = `${year}-${pad2(month + 1)}-01`;
          return (
            <button
              type="button"
              key={month}
              aria-label={`Go to ${monthName(first)}`}
              aria-current={
                first.slice(0, 7) === day.slice(0, 7) ? 'true' : undefined
              }
              onClick={() =>
                months.current?.children[month]?.scrollIntoView({
                  block: 'start',
                })
              }
            >
              {monthName(first).slice(0, 3)}
            </button>
          );
        })}
      </nav>
      <div
        ref={months}
        data-expanded={detailed}
        className="year tinted"
        style={color(habit ? habitColor(habit.color) : 'var(--accent)')}
      >
        {Array.from({ length: 12 }, (_, month) => (
          <MonthCard
            key={month}
            planner={planner}
            year={year}
            month={month}
            today={today}
            selected={day}
            only={habit}
          />
        ))}
      </div>
    </>
  );
}
