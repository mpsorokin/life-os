import { useRef, type TouchEvent } from 'react';
import { shareOf, tasksOn, type Planner } from '@/entities/planner/index.ts';
import { profileStore } from '@/entities/account/index.ts';
import {
  addDays,
  counted,
  fromDay,
  longDate,
  monthName,
  useStoredValue,
  weekOf,
  weekdayName,
  weekdayShort,
} from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { titleFor } from '../model/titleFor.ts';
import './dayHero.css';

const SWIPE_PX = 50;

interface Props {
  planner: Planner;
  day: string;
  today: string;
  hour: number;
  onOpen: (day: string) => void;
  onToggleTask: (id: string) => void;
  onStart: () => void; // plan the day by a template
}

// The plan before the day, what is left during it and the outcome after it
function noteFor(planner: Planner, day: string, today: string): string {
  const tasks = tasksOn(planner, day);
  const total = tasks.length;
  const left = tasks.filter((task) => !task.done).length;
  if (total === 0)
    return day < today
      ? 'No tasks were planned.'
      : 'Nothing here yet. That is fine.';
  if (day < today) return `${total - left} of ${counted(total, 'task')} done.`;
  if (day > today && left === total)
    return `${counted(total, 'task')} planned.`;
  if (left === 0) return 'All done. Time to rest.';
  return `${counted(left, 'task')} left. One at a time.`;
}

export default function DayHero({
  planner,
  day,
  today,
  hour,
  onOpen,
  onToggleTask,
  onStart,
}: Props) {
  const { name, location, message } = useStoredValue(profileStore);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tasks = tasksOn(planner, day);
  const main = tasks.find((task) => task.main);
  const previous = () => onOpen(addDays(day, -7));
  const next = () => onOpen(addDays(day, 7));

  // No arrows on a phone: swipe to change the week.
  const onTouchStart = (event: TouchEvent) => {
    const t = event.touches[0];
    touch.current =
      t && event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const from = touch.current;
    const to = event.changedTouches[0];
    touch.current = null;
    if (!from || !to) return;
    const dx = to.clientX - from.x;
    if (
      Math.abs(dx) < SWIPE_PX ||
      Math.abs(dx) < 2 * Math.abs(to.clientY - from.y)
    )
      return;
    if (dx > 0) previous();
    else next();
  };

  return (
    <section className="hero">
      <div className="hero-top">
        <div className="hero-number">{fromDay(day).getDate()}</div>
        <div className="hero-text">
          <div className="hero-date">
            <p>
              {weekdayName(day)}, {monthName(day)}
              {location && ` · ${location}`}
            </p>
            {day >= today && (
              <button type="button" onClick={onStart}>
                <Icon name="play" />
                {day === today ? 'Start my day' : 'Plan this day'}
              </button>
            )}
          </div>
          <h1>{titleFor(day, today, hour, name)}</h1>
          <p className="hand">
            {(day === today && message) || noteFor(planner, day, today)}
          </p>
        </div>
        {!main && tasks.length > 0 && day >= today && (
          <div className="hero-main">
            <span>If only one thing</span>
            <p>Open a task and mark it as the main one</p>
          </div>
        )}
        {main && (
          <div className="hero-main" data-done={main.done || undefined}>
            <span>If only one thing</span>
            <b>{main.title}</b>
            <button type="button" onClick={() => onToggleTask(main.id)}>
              {main.done ? 'Reopen' : 'Done'}
            </button>
          </div>
        )}
      </div>
      <div
        className="hero-week"
        role="group"
        aria-label="Week"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <button
          type="button"
          className="hero-arrow"
          aria-label="Previous week"
          onClick={previous}
        >
          <Icon name="chevron-left" />
        </button>
        {weekOf(day).map((d) => (
          <button
            type="button"
            key={d}
            className="hero-day"
            aria-current={d === day ? 'date' : undefined}
            aria-label={`${longDate(d)}${d === today ? ', today' : ''}`}
            onClick={() => onOpen(d)}
          >
            {weekdayShort(d)}
            <b data-today={d === today || undefined}>{fromDay(d).getDate()}</b>
            <i style={shareStyle(d > today ? 0 : (shareOf(planner, d) ?? 0))} />
          </button>
        ))}
        <button
          type="button"
          className="hero-arrow"
          aria-label="Next week"
          onClick={next}
        >
          <Icon name="chevron-right" />
        </button>
      </div>
    </section>
  );
}
