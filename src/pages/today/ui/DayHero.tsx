import { useRef, type KeyboardEvent, type Ref, type TouchEvent } from 'react';
import { Link } from 'react-router';
import {
  changePlanner,
  shareOf,
  spanOf,
  spanOn,
  startOn,
  tasksOn,
  toggleTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { profileStore } from '@/entities/account/index.ts';
import { editEvent, editTask } from '@/features/edit-task/index.ts';
import { FocusButton } from '@/features/focus-timer/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  dayAndMonthShort,
  fromDay,
  longDate,
  minuteIn,
  minuteOf,
  monthName,
  weekdayName,
  PHONE,
  useMedia,
  useStoredValue,
  weekOf,
  weekdayShort,
} from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { nextTimed } from '../model/cards.ts';
import { titleFor } from '../model/titleFor.ts';
import './dayHero.css';

const SWIPE_PX = 50;

interface Props {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
  isCompact: boolean;
  inSight?: Task[]; // what stands right below, so it is not named here
  onOpen: (day: string) => void;
  customize?: { ref: Ref<HTMLButtonElement>; open: () => void };
  onStart?: () => void; // plan the day by a template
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
  now,
  isCompact,
  inSight = [],
  onOpen,
  onStart,
  customize,
}: Props) {
  const { name, location, message } = useStoredValue(profileStore);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tasks = tasksOn(planner, day);
  const main = tasks.find((task) => task.main);
  // On a phone the day line and the tasks are below the screen, so what comes next today
  // stands here.
  const isPhone = useMedia(PHONE);
  const timed =
    isPhone && day === today
      ? nextTimed(planner, today, minuteIn(today, now))
      : null;
  const ahead =
    timed?.day === today && !inSight.some(({ id }) => id === timed.id)
      ? timed
      : null;
  const isMainNext = main !== undefined && ahead?.task?.id === main.id;
  const days = weekOf(day);
  const span = main && spanOf(main);
  const previous = () => onOpen(addDays(day, -7));
  const next = () => onOpen(addDays(day, 7));

  const moveDay = (event: KeyboardEvent<HTMLButtonElement>, date: string) => {
    const target = {
      ArrowLeft: addDays(date, -1),
      ArrowRight: addDays(date, 1),
      Home: days[0],
      End: days.at(-1),
    }[event.key];
    if (
      !target ||
      event.shiftKey ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return;
    event.preventDefault();
    const group = event.currentTarget.parentElement;
    onOpen(target);
    group
      ?.querySelector<HTMLButtonElement>('[aria-current="date"]')
      ?.focus({ preventScroll: true });
  };

  // On a phone a swipe changes the week too.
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
    <>
      <header className="day-heading">
        <div className="hero-date">
          <div className="day-label">
            <button
              type="button"
              className="return-day"
              title="Back to today"
              aria-label="Back to today"
              disabled={day === today}
              onClick={() => onOpen(today)}
            >
              <strong>{day === today ? 'Today' : dayAndMonthShort(day)}</strong>
              {day !== today && <Icon name="rotate-ccw" />}
            </button>
            <span>
              {weekdayName(day)}, {monthName(day)}
              {location && ' · ' + location}
            </span>
          </div>
          {day >= today ? (
            <button type="button" onClick={onStart}>
              <Icon name="play" />
              {day === today ? 'Start my day' : 'Plan this day'}
            </button>
          ) : (
            <Link to={pathTo.week(day, today)}>
              <Icon name="calendar-days" />
              Open in Planner
            </Link>
          )}
          <button
            type="button"
            className="hero-customize"
            aria-label="Customize Today"
            title="Customize Today"
            ref={customize?.ref}
            onClick={customize?.open}
          >
            <Icon name="sliders" />
            <span>Customize</span>
          </button>
        </div>
        <div
          className="hero-week"
          role="group"
          aria-label="Week"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => {
            touch.current = null;
          }}
        >
          <button
            type="button"
            className="hero-arrow"
            aria-label="Previous week"
            onClick={previous}
          >
            <Icon name="chevron-left" />
          </button>
          <div className="hero-days">
            {days.map((d) => (
              <button
                type="button"
                key={d}
                className="hero-day"
                aria-current={d === day ? 'date' : undefined}
                aria-label={`${longDate(d)}${d === today ? ', today' : ''}`}
                onClick={() => onOpen(d)}
                onKeyDown={(event) => moveDay(event, d)}
              >
                {weekdayShort(d)}
                <b data-today={d === today || undefined}>
                  {fromDay(d).getDate()}
                </b>
                <i
                  style={shareStyle(d > today ? 0 : (shareOf(planner, d) ?? 0))}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hero-arrow"
            aria-label="Next week"
            onClick={next}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      </header>
      <section className="hero landscape" data-compact={isCompact || undefined}>
        <div className="hero-text">
          <h1>{titleFor(day, today, Math.floor(minuteOf(now) / 60), name)}</h1>
          <p className="hero-note">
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
            <span>
              Main task
              {span &&
                ' · ' +
                  (main.minutes ? spanOn(day, span) : startOn(day, span.start))}
            </span>
            <b>{main.title}</b>
            <div className="hero-actions">
              <button
                type="button"
                onClick={() => changePlanner((p) => toggleTask(p, main.id))}
              >
                <Icon name={main.done ? 'undo-2' : 'check'} />
                {main.done ? 'Reopen' : 'Done'}
              </button>
              {day === today && !main.done && (
                <FocusButton task={main} showLength />
              )}
            </div>
          </div>
        )}
        {ahead && !isMainNext && (
          <button
            type="button"
            className="hero-next"
            onClick={() =>
              ahead.event ? editEvent(ahead.event) : editTask(ahead.task)
            }
          >
            <span>Next at {startOn(today, ahead.start)}</span>
            <b>{ahead.title}</b>
          </button>
        )}
      </section>
    </>
  );
}
