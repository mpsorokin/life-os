import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { Link } from 'react-router';
import {
  blockStyle,
  byTime,
  deadlinesOn,
  DIRECTIONS,
  HourGrid,
  hourScale,
  inboxTasks,
  laneOut,
  lengthLabel,
  minutesOf,
  overlapsOf,
  placeTask,
  slotAt,
  SNAP,
  snapLength,
  snapStart,
  spanLabel,
  spanOf,
  spotAt,
  tasksOfWeek,
  tasksOn,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import { offHours, shownDays } from '@/entities/account/index.ts';
import { editTask, moveTask, newTask } from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  dayLink,
  fromDay,
  minuteOf,
  mondayOf,
  timeLabel,
  toMinutes,
  toTime,
  weekdayShort,
  weekOf,
  type DragPoint,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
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

  const scale = hourScale(
    days
      .flatMap((date) => visible(tasksOn(planner, date)))
      .flatMap((task) => spanOf(task) ?? []),
    { start: calendar.shownFrom, end: calendar.shownTo },
  );

  // While a task is dragged, the grid shows the week as if it were dropped.
  const place = dragged?.place;
  const shown =
    dragged && place ? placeTask(planner, dragged.task.id, place) : planner;
  const isDragged = (task: Task) => task.id === dragged?.task.id;
  const onGrid = Boolean(place?.date && place.time);

  const blocks = days.flatMap((date, column) => {
    const timed = visible(tasksOn(shown, date)).flatMap((task) => {
      const span = spanOf(task);
      return span ? [{ task, column, ...span }] : [];
    });
    // The others keep their width while a task passes over them.
    return [
      ...laneOut(timed.filter(({ task }) => !isDragged(task))),
      ...timed
        .filter(({ task }) => isDragged(task))
        .map((item) => ({ ...item, lane: 0, lanes: 1 })),
    ];
  });
  // A stable order keeps the focus and lets the blocks glide.
  blocks.sort((a, b) => a.task.id.localeCompare(b.task.id));

  const clash = overlapsOf(
    calendar.overlaps && place?.date ? tasksOn(shown, place.date) : [],
  ).find(({ first, second }) => isDragged(first) || isDragged(second));

  const spotUnder = (point: DragPoint) =>
    spotAt(field.current, days, scale, point);

  const grab = (event: PointerEvent, task: Task) => {
    const span = task.date ? spanOf(task) : null;
    const minutes = span ? span.end - span.start : minutesOf(task);
    const held = spotUnder({ x: event.clientX, y: event.clientY });
    const offset = span && held ? held.minute - span.start : SNAP;
    drag(event, task, (point): Place | null => {
      const zone = document
        .elementFromPoint(point.x, point.y)
        ?.closest<HTMLElement>('[data-zone]')?.dataset.zone;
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
      return { date: spot.date, time: toTime(start), minutes };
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
            minutes: snapLength(
              spot.minute - offset - span.start,
              span.start,
              step,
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
    const minutes = span.end - span.start;
    if (!days.includes(date)) return;
    moveTask(task, {
      date,
      time: toTime(
        event.shiftKey
          ? span.start
          : snapStart(span.start + down, minutes, 0, 24 * 60, step),
      ),
      minutes: event.shiftKey
        ? snapLength(minutes + down, span.start, step)
        : minutes,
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
        openAt={Math.max((Math.floor(minuteOf(now) / 60) - 1) * 60, workStart)}
        offHours={(date) => offHours(calendar, date)}
        onAdd={({ date, minute }) =>
          newTask(date, { time: toTime(slotAt(minute)) })
        }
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
              to={dayLink(date, today)}
              aria-label={dayAndMonth(date)}
              draggable={false}
            >
              {weekdayShort(date)}
              <b>{fromDay(date).getDate()}</b>
            </Link>
            {chips(tasksOn(planner, date).filter((task) => !task.time))}
            {chips(deadlinesOn(planner, date), true)}
          </div>
        )}
      >
        {blocks.map((block) => {
          const { task } = block;
          return (
            <button
              type="button"
              key={task.id}
              className="hours-task tinted"
              aria-label={`${task.title}, ${dayAndMonth(task.date ?? day)}, ${spanLabel(block)}`}
              data-drag=""
              data-done={task.done || undefined}
              data-moving={isDragged(task) || undefined}
              data-short={block.end - block.start < 45 || undefined}
              style={blockStyle(DIRECTIONS[task.dir].color, scale, block)}
              onPointerDown={(event) => grab(event, task)}
              onKeyDown={(event) => onKeyDown(event, task)}
              onClick={() => editTask(task)}
            >
              <b>{task.title}</b>
              <small>{spanLabel(block)}</small>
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
        {chips(inboxTasks(planner).filter((task) => !task.done))}
      </section>
      <p className="muted week-tip">
        Drag tasks between days and hours, the bottom edge changes the length.
        On the keyboard: arrows and Shift with arrows.
      </p>
      {dragged && !onGrid && !dragged.resize && <TaskGhost {...dragged} />}
    </>
  );
}
