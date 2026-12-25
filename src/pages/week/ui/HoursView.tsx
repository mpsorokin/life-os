import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router';
import {
  atMinute,
  blockStyle,
  byTime,
  deadlinesOn,
  MilestoneMarks,
  DIRECTIONS,
  EVENT_KINDS,
  eventEntries,
  eventLabel,
  filledIn,
  HourGrid,
  hourScale,
  inboxTasks,
  laneOut,
  lengthLabel,
  nudge,
  overlapsOf,
  placeTask,
  slotAt,
  SNAP,
  snapLength,
  snapStart,
  spanOf,
  spanOn,
  spotAt,
  taskEntries,
  tasksOfWeek,
  tasksOn,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import { offHours, shownDays } from '@/entities/account/index.ts';
import {
  editEvent,
  editTask,
  EVENT_ICONS,
  lengthOnGrid,
  moveTask,
  newTask,
} from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  DAY,
  dayAndMonth,
  elementAt,
  fromDay,
  minuteIn,
  mondayOf,
  timeLabel,
  toMinutes,
  weekdayShort,
  weekOf,
  type DragPoint,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { LoadMark } from '@/widgets/day-load/index.ts';
import { useTaskDrag } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';

export default function HoursView(props: ViewProps) {
  const { planner, day, today, now, calendar, visible, hasPlans } = props;
  const { step } = calendar;
  const field = useRef<HTMLDivElement>(null);
  const { dragged, drag } = useTaskDrag();
  const days = shownDays(
    weekOf(day),
    calendar,
    (d) => d === day || hasPlans(d),
  );
  const monday = mondayOf(day);
  const workStart = calendar.work ? toMinutes(calendar.workFrom) - 60 : 8 * 60;

  const current = minuteIn(today, now);
  const scale = hourScale(
    [
      ...days.flatMap((date) => [
        ...taskEntries(visible(tasksOn(planner, date))),
        ...eventEntries(planner, date),
      ]),
      // After midnight the day goes on, and so do its hours.
      ...(days.includes(today) && current >= DAY
        ? [{ start: current, end: current + 1 }]
        : []),
    ],
    { start: calendar.shownFrom, end: calendar.shownTo },
  );

  const last = Math.max(DAY, scale.to);

  // While a task is dragged, the grid shows the week as if it were dropped.
  const place = dragged?.place;
  const shown =
    dragged && place ? placeTask(planner, dragged.task.id, place) : planner;
  const isDragged = (task: Task) => task.id === dragged?.task.id;
  const onGrid = Boolean(place?.date && place.time);

  const blocks = days.flatMap((date, column) => {
    const timed = [
      ...taskEntries(visible(tasksOn(shown, date))),
      ...eventEntries(shown, date),
    ].map((entry, _, all) => ({
      ...entry,
      date,
      column,
      filled: filledIn(entry, all),
    }));
    // The others keep their width while a task passes over them.
    return [
      ...laneOut(timed.filter(({ task }) => !task || !isDragged(task))),
      ...timed
        .filter(({ task }) => task && isDragged(task))
        .map((item) => ({ ...item, lane: 0, lanes: 1 })),
    ];
  });
  // A stable order keeps the focus and lets the blocks glide.
  blocks.sort((a, b) => a.id.localeCompare(b.id) || a.column - b.column);

  const clash = overlapsOf(
    calendar.overlaps && place?.date
      ? [
          ...taskEntries(tasksOn(shown, place.date)),
          ...eventEntries(shown, place.date),
        ]
      : [],
  ).find(({ first, second }) =>
    [first.id, second.id].includes(dragged?.task.id ?? ''),
  );

  const spotUnder = (point: DragPoint) =>
    spotAt(field.current, days, scale, point);

  const grab = (event: PointerEvent, task: Task) => {
    const span = task.date ? spanOf(task) : null;
    const minutes = span ? span.end - span.start : lengthOnGrid(task);
    const held = spotUnder({ x: event.clientX, y: event.clientY });
    const offset = span && held ? held.minute - span.start : SNAP;
    drag(event, task, (point): Place | null => {
      const zone = elementAt(point, '[data-zone]')?.dataset.zone;
      const spot = spotUnder(point);
      if (!zone || !spot) return null;
      if (zone === 'inbox') return { date: null, time: null };
      if (zone === 'week') return { date: null, week: monday, time: null };
      if (zone === 'day') return { date: spot.date, time: null };
      const start = snapStart(
        spot.minute - offset,
        minutes,
        scale.from,
        scale.to,
        step,
      );
      return { date: spot.date, ...atMinute(start), minutes };
    });
  };

  const resize = (event: PointerEvent, task: Task) => {
    event.stopPropagation();
    const span = spanOf(task);
    const held = spotUnder({ x: event.clientX, y: event.clientY });
    if (!span || !held) return;
    const offset = held.minute - span.end;
    drag(
      event,
      task,
      (point) => {
        const spot = spotUnder(point);
        return (
          spot && {
            date: task.date,
            time: task.time,
            night: task.night,
            minutes: snapLength(
              spot.minute - offset - span.start,
              span.start,
              step,
              last,
            ),
          }
        );
      },
      true,
    );
  };

  // Arrows move a task by time and by day, Shift with arrows changes its length.
  const onKeyDown = (event: KeyboardEvent, task: Task) => {
    const span = spanOf(task);
    const down = { ArrowUp: -step, ArrowDown: step }[event.key] ?? 0;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0;
    if (!span || !task.date || (!down && !side)) return;
    event.preventDefault();
    const date = addDays(task.date, side);
    if (days.includes(date))
      moveTask(task, {
        date,
        ...nudge(span, down, event.shiftKey, step, last),
      });
  };

  const chips = (tasks: Task[], deadline = false) =>
    visible(tasks)
      .sort(byTime)
      .map((task) => (
        <button
          type="button"
          key={task.id}
          className="hours-chip tinted"
          style={color(DIRECTIONS[task.dir].color)}
          data-drag=""
          data-done={task.done || undefined}
          data-moving={isDragged(task) || undefined}
          onPointerDown={(event) => grab(event, task)}
          onClick={() => editTask(task)}
        >
          {deadline && (
            <i role="img" aria-label="Deadline:">
              <Icon name="flag" />
            </i>
          )}
          {deadline && task.due?.time && timeLabel(task.due.time)} {task.title}
        </button>
      ));

  return (
    <>
      <HourGrid
        label="Week by the hour"
        field={field}
        days={days}
        day={day}
        now={now}
        today={today}
        scale={scale}
        // The present or the start of the working day
        openAt={Math.max((Math.floor(current / 60) - 1) * 60, workStart)}
        offHours={(date) => offHours(calendar, date)}
        onAdd={({ date, minute }) => newTask(date, atMinute(slotAt(minute)))}
        head={(date) => (
          <div
            key={date}
            className="hours-head"
            data-zone="day"
            data-today={date === today || undefined}
            data-over={
              (place && !place.time && place.date === date) || undefined
            }
          >
            <Link
              to={pathTo.day(date, today)}
              aria-label={dayAndMonth(date)}
              draggable={false}
            >
              {weekdayShort(date)}
              <b>{fromDay(date).getDate()}</b>
            </Link>
            <LoadMark planner={shown} day={date} calendar={calendar} />
            <MilestoneMarks planner={planner} day={date} />
            {chips(tasksOn(planner, date).filter((task) => !task.time))}
            {chips(deadlinesOn(planner, date), true)}
          </div>
        )}
      >
        {blocks.map((block) => {
          const { task, event, date } = block;
          const short = block.end - block.start < 45 || undefined;
          if (event) {
            const when = [
              eventLabel(event, date),
              block.filled > 0 &&
                `${lengthLabel(block.filled)} of ${lengthLabel(block.end - block.start)} filled`,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <button
                type="button"
                key={`${event.id}-${date}`}
                className="hours-task tinted"
                aria-label={`${event.title}, ${dayAndMonth(date)}, ${when}, ${EVENT_KINDS[event.kind].toLowerCase()}`}
                data-kind={event.kind}
                data-short={short}
                style={blockStyle(DIRECTIONS[event.dir].color, scale, block)}
                onClick={() => editEvent(event)}
              >
                <b>
                  <Icon name={EVENT_ICONS[event.kind]} /> {event.title}
                </b>
                <small>{when}</small>
              </button>
            );
          }
          return (
            <button
              type="button"
              key={task.id}
              className="hours-task tinted"
              aria-label={`${task.title}, ${dayAndMonth(date)}, ${spanOn(date, block)}`}
              data-drag=""
              data-done={task.done || undefined}
              data-moving={isDragged(task) || undefined}
              data-short={short}
              style={blockStyle(DIRECTIONS[task.dir].color, scale, block)}
              onPointerDown={(event) => grab(event, task)}
              onKeyDown={(event) => onKeyDown(event, task)}
              onClick={() => editTask(task)}
            >
              <b>{task.title}</b>
              <small>{spanOn(date, block)}</small>
              {isDragged(task) && clash && (
                <em>
                  <Icon name="triangle-alert" />
                  {lengthLabel(clash.end - clash.start)}
                </em>
              )}
              <i data-edge="" onPointerDown={(event) => resize(event, task)} />
            </button>
          );
        })}
      </HourGrid>
      <section
        className="hours-inbox"
        aria-label="For the week"
        data-zone="week"
        data-over={place && !place.date && place.week ? '' : undefined}
      >
        <h2>
          <Icon name="calendar-days" />
          For the week
        </h2>
        {chips(tasksOfWeek(planner, monday))}
      </section>
      <section
        className="hours-inbox"
        aria-label="Inbox"
        data-zone="inbox"
        data-over={(place && !place.date && !place.week) || undefined}
      >
        <h2>
          <Icon name="inbox" />
          Inbox
        </h2>
        {chips(inboxTasks(planner))}
      </section>
      <p className="muted week-tip">
        Drag tasks between days and hours, the bottom edge changes the length.
        On the keyboard: arrows and Shift with arrows. Events change in their
        form.
      </p>
      {dragged && !onGrid && !dragged.resize && <TaskGhost {...dragged} />}
    </>
  );
}
