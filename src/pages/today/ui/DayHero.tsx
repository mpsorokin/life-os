import { useRef, type KeyboardEvent, type Ref, type TouchEvent } from 'react';
import { Link } from 'react-router';
import {
  changePlanner,
  TaskMarks,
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
import { TimerButton } from '@/features/track-time/index.ts';
import {
  editEvent,
  editTask,
  MoveButton,
  newTask,
} from '@/features/edit-task/index.ts';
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
  timeView?: boolean;
  featured?: Task;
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
  return `${counted(left, 'task')} left.`;
}

export default function DayHero({
  planner,
  day,
  today,
  now,
  isCompact,
  inSight = [],
  featured,
  timeView,
  onOpen,
  onStart,
  customize,
}: Props) {
  const { name, location, message } = useStoredValue(profileStore);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tasks = tasksOn(planner, day);
  const main = featured ?? tasks.find((task) => task.main);
  const isPhone = useMedia(PHONE);
  const timed =
    day >= today && (isCompact || isPhone)
      ? nextTimed(planner, day, day === today ? minuteIn(day, now) : 0)
      : null;
  const ahead =
    timed?.day === day &&
    (!timed.task || !inSight.some((task) => task.id === timed.task?.id))
      ? timed
      : null;
  const isMainNext = !!main && ahead?.task?.id === main.id;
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
      <header className="day-heading" data-compact={isCompact || undefined}>
        {isCompact && (
          <h1 className="sr-only">
            {day === today && name
              ? titleFor(day, today, Math.floor(minuteOf(now) / 60), name)
              : day === today
                ? 'Today'
                : longDate(day)}
          </h1>
        )}
        <div className="hero-date">
          <div className="day-label">
            <button
              type="button"
              className="return-day"
              title="Back to today"
              aria-label="Back to today"
              data-today={day === today || undefined}
              disabled={day === today}
              onClick={() => onOpen(today)}
            >
              <strong>{day === today ? 'Today' : dayAndMonthShort(day)}</strong>
              {day !== today && <Icon name="rotate-ccw" />}
              <span>
                {weekdayShort(day)}
                {day === today && ', ' + dayAndMonthShort(day)}
              </span>
            </button>
            {location && <span className="hero-location">{location}</span>}
          </div>
          {day >= today ? (
            <button
              type="button"
              onClick={onStart}
              aria-label={day === today ? 'Start my day' : 'Plan this day'}
            >
              <Icon name="play" />
              {isPhone
                ? 'Plan day'
                : day === today
                  ? 'Start my day'
                  : 'Plan this day'}
            </button>
          ) : (
            <Link to={pathTo.week(day, today)} aria-label="Open in Planner">
              <Icon name="calendar-days" />
              {isPhone ? 'Planner' : 'Open in Planner'}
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
      {!timeView &&
        ahead &&
        !isMainNext &&
        (!isCompact || main || !ahead.event) && (
          <button
            type="button"
            className="hero-next"
            onClick={() =>
              ahead.event
                ? editEvent(ahead.event)
                : ahead.task && editTask(ahead.task)
            }
          >
            <span>Next at {startOn(day, ahead.start)}</span>
            <b>{ahead.title}</b>
          </button>
        )}
      {!timeView && (
        <section
          className="hero landscape"
          data-compact={isCompact || undefined}
        >
          {!isCompact && (
            <div className="hero-text">
              <h1>
                {titleFor(day, today, Math.floor(minuteOf(now) / 60), name)}
              </h1>
              <p className="hero-note">
                {(day === today && message) || noteFor(planner, day, today)}
              </p>
            </div>
          )}
          {isCompact && day === today && (message || name) && (
            <p className="hero-note">
              {name &&
                titleFor(day, today, Math.floor(minuteOf(now) / 60), name)}
              {name && message && ' · '}
              {message}
            </p>
          )}
          {isCompact && !main && ahead?.event ? (
            <div className="hero-main">
              <span>Next at {startOn(day, ahead.start)}</span>
              <button
                className="main-name"
                type="button"
                onClick={() => ahead.event && editEvent(ahead.event)}
              >
                {ahead.title}
              </button>
            </div>
          ) : main ? (
            <div className="hero-main" data-done={main.done || undefined}>
              <span>
                {main.main ? 'Main task' : 'Next up'}
                {span &&
                  ' · ' +
                    (main.minutes
                      ? spanOn(day, span)
                      : startOn(day, span.start))}
              </span>
              <div className="main-line">
                <button
                  type="button"
                  className="main-check"
                  role={main.main ? undefined : 'checkbox'}
                  aria-checked={main.main ? undefined : main.done}
                  title={main.done ? 'Reopen' : 'Done'}
                  aria-label={
                    main.main ? (main.done ? 'Reopen' : 'Done') : main.title
                  }
                  onClick={() => changePlanner((p) => toggleTask(p, main.id))}
                >
                  <Icon name={main.done ? 'undo-2' : 'check'} />
                </button>
                <button
                  className="main-name"
                  aria-label={
                    span
                      ? main.title +
                        ' ' +
                        (main.minutes
                          ? spanOn(day, span)
                          : startOn(day, span.start))
                      : main.title
                  }
                  type="button"
                  onClick={() => editTask(main)}
                >
                  {main.title}
                </button>
              </div>
              <div className="main-marks">
                <TaskMarks planner={planner} task={main} now={now} />
              </div>
              <div className="hero-actions">
                {day === today && !main.done && (
                  <FocusButton task={main} showLength />
                )}
                <TimerButton task={main} planner={planner} labelled />
                <MoveButton task={main} />
              </div>
            </div>
          ) : day >= today && !tasks.length ? (
            <div className="hero-actions">
              <button type="button" onClick={() => newTask(day)}>
                Add a task
              </button>
              <button type="button" onClick={onStart}>
                Plan from template
              </button>
            </div>
          ) : !isCompact && day >= today ? (
            <div className="hero-main">
              <span>If only one thing</span>
              <p>Open a task and mark it as the main one</p>
            </div>
          ) : (
            isCompact && <b>{noteFor(planner, day, today)}</b>
          )}
        </section>
      )}
    </>
  );
}
