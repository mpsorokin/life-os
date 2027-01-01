import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import {
  deadlinesOn,
  DIRECTIONS,
  eventsOn,
  MilestoneMarks,
  tasksOn,
} from '@/entities/planner/index.ts';
import { shownDays } from '@/entities/account/index.ts';
import {
  TaskItem,
  editEvent,
  editTask,
  EVENT_ICONS,
} from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  counted,
  dayAndMonth,
  fromDay,
  longDate,
  monthWeeks,
  timeLabel,
  WEEKDAY_LABELS,
  weekdayOf,
  weekNumber,
  weekOf,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { placeOnDay, useTaskDrag } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import DayContents from './DayContents.tsx';
import TaskGhost from './TaskGhost.tsx';
import './month.css';

const SHOWN = 3;

export default function MonthView(props: ViewProps) {
  const { planner, day, today, calendar, visible, hasPlans } = props;
  const { dragged, drag } = useTaskDrag();
  const weeks = monthWeeks(day);
  // A column goes away as a whole, when none of its days has plans.
  const columns = shownDays(weekOf(day), calendar, (sample) =>
    weeks
      .flat()
      .some(
        (d) => weekdayOf(d) === weekdayOf(sample) && (d === day || hasPlans(d)),
      ),
  ).map(weekdayOf);
  return (
    <>
      <div
        className="plan-month"
        style={{ '--columns': columns.length } as CSSProperties}
      >
        {columns.map((weekday) => (
          <small key={weekday}>{WEEKDAY_LABELS[weekday - 1]}</small>
        ))}
        {weeks
          .flat()
          .filter((date) => columns.includes(weekdayOf(date)))
          .map((date) => {
            const planned = visible(tasksOn(planner, date));
            const tasks = [...planned, ...deadlinesOn(planner, date)];
            const events = eventsOn(planner, date);
            const room = Math.max(0, SHOWN - events.length);
            const hidden =
              tasks.length - room + Math.max(0, events.length - SHOWN);
            return (
              <div
                key={date}
                className="plan-day"
                data-drop={date}
                data-chosen={date === day || undefined}
                data-today={date === today || undefined}
                data-other={date.slice(0, 7) !== day.slice(0, 7) || undefined}
                data-over={dragged?.place?.date === date || undefined}
              >
                {/* The link covers the whole cell, tasks lie above it */}
                <Link
                  to={pathTo.day(date, today)}
                  draggable={false}
                  aria-label={`${dayAndMonth(date)}, ${counted(tasks.length, 'task')}${events.length > 0 ? `, ${counted(events.length, 'event')}` : ''}`}
                >
                  <b>{fromDay(date).getDate()}</b>
                </Link>
                {calendar.weekNumbers && weekdayOf(date) === 1 && (
                  <span
                    className="plan-week"
                    title={`Week ${weekNumber(date)}`}
                  >
                    W{weekNumber(date)}
                  </span>
                )}
                <MilestoneMarks planner={planner} day={date} />
                {events.slice(0, SHOWN).map((event) => (
                  <button
                    type="button"
                    key={event.id}
                    className="plan-task tinted"
                    style={color(DIRECTIONS[event.dir].color)}
                    title={event.title}
                    data-kind={event.kind}
                    onClick={() => editEvent(event)}
                  >
                    <i>
                      <Icon name={EVENT_ICONS[event.kind]} />
                    </i>
                    {event.date === date && (
                      <small>{timeLabel(event.time)}</small>
                    )}
                    {event.title}
                  </button>
                ))}
                {tasks.slice(0, room).map((task) => (
                  <button
                    type="button"
                    key={task.id}
                    className="plan-task tinted"
                    style={color(DIRECTIONS[task.dir].color)}
                    title={task.title}
                    data-drag=""
                    data-done={task.done || undefined}
                    data-moving={dragged?.task.id === task.id || undefined}
                    onPointerDown={(event) =>
                      drag(event, task, placeOnDay(task))
                    }
                    onClick={() => editTask(task)}
                  >
                    {planned.includes(task) ? (
                      task.time && <small>{timeLabel(task.time)}</small>
                    ) : (
                      <i role="img" aria-label="Deadline:">
                        <Icon name="flag" />
                      </i>
                    )}
                    {task.title}
                  </button>
                ))}
                {hidden > 0 && <span className="plan-more">{hidden} more</span>}
                <span className="plan-bars" aria-hidden="true">
                  {[...events, ...tasks].slice(0, SHOWN).map((item) => (
                    <i
                      key={item.id}
                      className="tinted"
                      style={color(DIRECTIONS[item.dir].color)}
                    />
                  ))}
                </span>
              </div>
            );
          })}
      </div>

      <section className="card month-agenda" aria-label="Day schedule">
        <div className="card-top">
          <h2>{longDate(day)}</h2>
          <Link className="add" to={pathTo.day(day, today)}>
            Open day <Icon name="chevron-right" />
          </Link>
        </div>
        <DayContents
          empty={<p className="muted">No tasks or events for this day</p>}
          date={day}
          planner={planner}
          visible={visible}
          row={(task) => (
            <TaskItem
              key={task.id}
              planner={planner}
              task={task}
              now={props.now}
            />
          )}
        />
      </section>
      <p className="muted week-tip">
        Tap a day to open it. On a wide screen you can drag tasks between days.
      </p>
      {dragged && <TaskGhost {...dragged} />}
    </>
  );
}
