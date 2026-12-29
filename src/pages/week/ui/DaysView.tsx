import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  byTime,
  deadlinesOn,
  inboxTasks,
  MilestoneMarks,
  placeTask,
  priorityTotal,
  tasksOfWeek,
  tasksOn,
  type Task,
} from '@/entities/planner/index.ts';
import { shownDays } from '@/entities/account/index.ts';
import { EventItem, newTask, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  counted,
  fromDay,
  longDate,
  mondayOf,
  useStoredValue,
  weekdayName,
  weekdayShort,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { LoadMark } from '@/widgets/day-load/index.ts';
import { TopThree } from '@/widgets/top-three/index.ts';
import { dayRows } from '../model/dayRows.ts';
import { placeOnDay, useTaskDrag, WEEK } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import { weekOpen, type WeekOpen } from '../model/weekOpen.ts';
import TaskGhost from './TaskGhost.tsx';
import WeekFold from './WeekFold.tsx';

interface Props extends ViewProps {
  onOpen: (day: string) => void;
}

// A phone shows one day at a time under a line with the dates, and the parts of the whole
// week folded. All of it is always on the page and only hidden, so a print has the week.
export default function DaysView(props: Props) {
  const { planner, day, today, now, calendar, visible, hasPlans, onOpen } =
    props;
  const open = useStoredValue(weekOpen);
  const toggle = (part: keyof WeekOpen) =>
    weekOpen.set({ ...open, [part]: !open[part] });
  const { dragged, drag } = useTaskDrag();
  const days = shownDays(
    weekOf(day),
    calendar,
    (d) => d === day || hasPlans(d),
  );

  const monday = mondayOf(day);
  // While a task is dragged, the load of both days is as if it were dropped.
  const shown = dragged?.place
    ? placeTask(planner, dragged.task.id, dragged.place)
    : planner;

  const column = (date: string | null, week?: string) => ({
    'data-drop': week ? WEEK + week : (date ?? ''),
    'data-over':
      (dragged?.place &&
        dragged.place.date === date &&
        dragged.place.week === week) ||
      undefined,
  });
  const row = (task: Task) => (
    <TaskItem
      key={task.id}
      planner={planner}
      task={task}
      now={now}
      action={<TimerButton planner={planner} task={task} />}
      moving={dragged?.task.id === task.id}
      onGrab={(event) => drag(event, task, placeOnDay(task))}
    />
  );
  const rows = (tasks: Task[]) => (
    <ul>{[...visible(tasks)].sort(byTime).map(row)}</ul>
  );
  const add = (date: string | null, week?: string) => (
    <button
      type="button"
      className="add"
      onClick={() => newTask(date, { week })}
    >
      <Icon name="plus" />
      Add
    </button>
  );
  const dayContent = (date: string) => {
    const { timed, untimed } = dayRows(
      planner,
      date,
      visible(tasksOn(planner, date)),
    );
    const due = deadlinesOn(planner, date);
    return (
      <>
        {timed.length > 0 && (
          <ul>
            {timed.map(({ task, event }) =>
              task ? (
                row(task)
              ) : (
                <EventItem
                  key={event.id}
                  planner={planner}
                  event={event}
                  day={date}
                />
              ),
            )}
          </ul>
        )}
        {untimed.length > 0 && (
          <>
            {timed.length > 0 && <h3>No time</h3>}
            <ul>{untimed.map(row)}</ul>
          </>
        )}
        {due.length > 0 && (
          <>
            <h3>Deadlines</h3>
            <ul>{due.map(row)}</ul>
          </>
        )}
        {add(date)}
      </>
    );
  };

  const list = useRef<HTMLDivElement>(null);
  const showDay = (date: string) =>
    list.current
      ?.querySelector(`[data-drop="${date}"]`)
      ?.scrollIntoView({ block: 'start' });
  // The days before the chosen one come and go above it, so it is brought back into
  // sight, but only after a press here.
  const isPressed = useRef(false);
  useLayoutEffect(() => {
    if (isPressed.current)
      list.current
        ?.querySelector('[data-chosen]')
        ?.scrollIntoView({ block: 'start' });
    isPressed.current = false;
  }, [open.whole]);
  const top = priorityTotal(planner, monday);
  const ofWeek = tasksOfWeek(planner, monday);
  const waiting = ofWeek.filter((task) => !task.done).length;

  return (
    <>
      <div
        className="week-dates"
        role="group"
        aria-label="Day"
        data-drag-still=""
        data-dragging={dragged ? '' : undefined}
      >
        {days.map((d) => (
          <button
            type="button"
            key={d}
            aria-label={`${longDate(d)}${d === today ? ', today' : ''}`}
            aria-current={d === day ? 'date' : undefined}
            {...column(d)}
            onClick={() => {
              onOpen(d);
              if (open.whole) showDay(d);
            }}
          >
            {weekdayShort(d)}
            <b data-today={d === today || undefined}>{fromDay(d).getDate()}</b>
            <i data-on={hasPlans(d) || undefined} />
          </button>
        ))}
      </div>
      <div className="week-top" data-closed={!open.top || undefined}>
        <WeekFold
          icon="star"
          name="Top three"
          count={top.total > 0 ? `${top.done} of ${top.total}` : 'Not chosen'}
          isOpen={open.top}
          onToggle={() => toggle('top')}
        />
        <TopThree planner={planner} day={day} today={today} now={now} />
      </div>
      <section
        className="week-day week-whole"
        aria-label="For the week"
        data-closed={!open.week || undefined}
        {...column(null, monday)}
      >
        <WeekFold
          icon="calendar-days"
          name="For the week"
          count={waiting > 0 ? counted(waiting, 'task') : 'Nothing open'}
          isOpen={open.week}
          onToggle={() => toggle('week')}
        />
        <h2 className="week-name">
          <Icon name="calendar-days" />
          For the week
        </h2>
        {rows(ofWeek)}
        {add(null, monday)}
      </section>
      <div className="week" ref={list} data-one={!open.whole || undefined}>
        {days.map((d) => (
          <section
            key={d}
            className="week-day"
            aria-label={longDate(d)}
            data-today={d === today || undefined}
            data-chosen={d === day || undefined}
            {...column(d)}
          >
            <Link to={pathTo.day(d, today)} draggable={false}>
              <b>{fromDay(d).getDate()}</b>
              {weekdayName(d)}
            </Link>
            <LoadMark planner={shown} day={d} calendar={calendar} />
            <MilestoneMarks planner={planner} day={d} />
            {dayContent(d)}
          </section>
        ))}
        <section
          className="week-day week-inbox"
          aria-label="Inbox"
          {...column(null)}
        >
          <h2>
            <Icon name="inbox" />
            Inbox
          </h2>
          {rows(inboxTasks(planner))}
          {add(null)}
        </section>
      </div>
      <button
        type="button"
        className="add week-more"
        aria-expanded={open.whole}
        onClick={() => {
          isPressed.current = true;
          toggle('whole');
        }}
      >
        <Icon name={open.whole ? 'chevron-up' : 'chevron-down'} />
        {open.whole ? 'Show one day' : 'Show the whole week'}
      </button>
      <p className="muted week-tip">
        Drag a task to another day or tap it to change its date. On a phone,
        hold the task first, then take it to one of the dates on top.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
