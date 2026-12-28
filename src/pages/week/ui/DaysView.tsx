import { useRef } from 'react';
import { Link } from 'react-router';
import {
  byTime,
  deadlinesOn,
  eventsOn,
  inboxTasks,
  MilestoneMarks,
  placeTask,
  tasksOfWeek,
  tasksOn,
  type Task,
} from '@/entities/planner/index.ts';
import { shownDays } from '@/entities/account/index.ts';
import { EventItem, newTask, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  fromDay,
  longDate,
  mondayOf,
  weekdayName,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { LoadMark } from '@/widgets/day-load/index.ts';
import { TopThree } from '@/widgets/top-three/index.ts';
import { placeOnDay, useTaskDrag, WEEK } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';

export default function DaysView(props: ViewProps) {
  const { planner, day, today, now, calendar, visible, hasPlans } = props;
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
  const content = (tasks: Task[], date: string | null, week?: string) => (
    <>
      <ul>
        {date &&
          eventsOn(planner, date).map((event) => (
            <EventItem
              key={event.id}
              planner={planner}
              event={event}
              day={date}
            />
          ))}
        {[
          ...visible(tasks).sort(byTime),
          ...(date ? deadlinesOn(planner, date) : []),
        ].map((task) => (
          <TaskItem
            key={task.id}
            planner={planner}
            task={task}
            now={now}
            action={<TimerButton planner={planner} task={task} />}
            moving={dragged?.task.id === task.id}
            onGrab={(event) => drag(event, task, placeOnDay(task))}
          />
        ))}
      </ul>
      <button
        type="button"
        className="add"
        onClick={() => newTask(date, { week })}
      >
        <Icon name="plus" />
        Add
      </button>
    </>
  );

  const list = useRef<HTMLDivElement>(null);

  return (
    <>
      {days.includes(today) && (
        <button
          type="button"
          className="add week-today"
          onClick={() => {
            const column =
              list.current?.querySelector<HTMLElement>('[data-today]');
            column?.scrollIntoView({ block: 'start' });
            column
              ?.querySelector<HTMLElement>('a')
              ?.focus({ preventScroll: true });
          }}
        >
          <Icon name="chevron-down" />
          Go to {longDate(today)}
        </button>
      )}
      <div className="week-top">
        <TopThree planner={planner} day={day} today={today} now={now} />
      </div>
      <section
        className="week-day week-whole"
        aria-label="For the week"
        {...column(null, monday)}
      >
        <h2>
          <Icon name="calendar-days" />
          For the week
        </h2>
        {content(tasksOfWeek(planner, monday), null, monday)}
      </section>
      <div className="week" ref={list}>
        {days.map((d) => (
          <section
            key={d}
            className="week-day"
            aria-label={longDate(d)}
            data-today={d === today || undefined}
            {...column(d)}
          >
            <Link to={pathTo.day(d, today)} draggable={false}>
              <b>{fromDay(d).getDate()}</b>
              {weekdayName(d)}
            </Link>
            <LoadMark planner={shown} day={d} calendar={calendar} />
            <MilestoneMarks planner={planner} day={d} />
            {content(tasksOn(planner, d), d)}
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
          {content(inboxTasks(planner), null)}
        </section>
      </div>
      <p className="muted week-tip">
        Drag a task to another day or tap it to change its date. On a phone,
        hold the task first.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
