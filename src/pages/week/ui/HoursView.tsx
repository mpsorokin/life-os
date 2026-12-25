import {
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router';
import {
  byTime,
  deadlinesOn,
  DIRECTIONS,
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
  tasksOfWeek,
  tasksOn,
  toTime,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask, moveTask, newTask } from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  fromDay,
  mondayOf,
  weekdayShort,
  weekOf,
  type DragPoint,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { useTaskDrag } from '../model/useTaskDrag.ts';
import type { ViewProps } from '../model/viewProps.ts';
import TaskGhost from './TaskGhost.tsx';

const HOUR = 60;
const FIRST = 7;
const LAST = 23;

// The week by the hour. All tasks lie in one layer over the columns, so a
// dragged one glides between days instead of being drawn again.
export default function HoursView({ planner, day, today, now }: ViewProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const { dragged, drag } = useTaskDrag();
  const days = weekOf(day);

  const monday = mondayOf(day);

  const spans = days
    .flatMap((date) => tasksOn(planner, date))
    .flatMap((task) => spanOf(task) ?? []);
  const from =
    Math.min(FIRST, ...spans.map((s) => Math.floor(s.start / HOUR))) * HOUR;
  const to =
    Math.max(LAST, ...spans.map((s) => Math.ceil(s.end / HOUR))) * HOUR;
  const share = (minute: number) => ((minute - from) / (to - from)) * 100;

  // While a task is dragged, the grid shows the week as if it were dropped.
  const place = dragged?.place;
  const shown =
    dragged && place ? placeTask(planner, dragged.task.id, place) : planner;
  const isDragged = (task: Task) => task.id === dragged?.task.id;
  const onGrid = Boolean(place?.date && place.time);

  const blocks = days.flatMap((date, column) => {
    const timed = tasksOn(shown, date).flatMap((task) => {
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

  const clash = overlapsOf(place?.date ? tasksOn(shown, place.date) : []).find(
    ({ first, second }) => isDragged(first) || isDragged(second),
  );

  // Open at the present or at the start of the working day.
  useEffect(() => {
    const box = scroller.current;
    const grid = field.current;
    if (!box || !grid) return;
    const start = new Date().getHours() * HOUR;
    box.scrollTop =
      (grid.clientHeight * (Math.max(start - HOUR, 8 * HOUR) - from)) /
      (to - from);
    box.scrollLeft = (grid.clientWidth / 7) * days.indexOf(day);
    // Only when the week changes
    // oxlint-disable-next-line react/exhaustive-deps
  }, [days[0]]);

  const spotAt = ({ x, y }: DragPoint) => {
    const rect = field.current?.getBoundingClientRect();
    if (!rect) return null;
    const column = Math.floor(((x - rect.left) / rect.width) * 7);
    const date = days[Math.min(Math.max(column, 0), 6)] ?? day;
    return {
      date,
      minute: from + ((y - rect.top) / rect.height) * (to - from),
    };
  };

  const grab = (event: PointerEvent, task: Task) => {
    const span = task.date ? spanOf(task) : null;
    const minutes = span ? span.end - span.start : minutesOf(task);
    const held = spotAt({ x: event.clientX, y: event.clientY });
    const offset = span && held ? held.minute - span.start : SNAP;
    drag(event, task, (point): Place | null => {
      const zone = document
        .elementFromPoint(point.x, point.y)
        ?.closest<HTMLElement>('[data-zone]')?.dataset.zone;
      const spot = spotAt(point);
      if (!zone || !spot) return null;
      if (zone === 'inbox') return { date: null, time: null };
      if (zone === 'week') return { date: null, week: monday, time: null };
      if (zone === 'day') return { date: spot.date, time: null };
      const start = snapStart(spot.minute - offset, minutes, from, to);
      return { date: spot.date, time: toTime(start), minutes };
    });
  };

  const resize = (event: PointerEvent, task: Task) => {
    event.stopPropagation();
    const span = spanOf(task);
    const held = spotAt({ x: event.clientX, y: event.clientY });
    if (!span || !held) return;
    const offset = held.minute - span.end;
    drag(
      event,
      task,
      (point) => {
        const spot = spotAt(point);
        return (
          spot && {
            date: task.date,
            time: task.time,
            minutes: snapLength(spot.minute - offset - span.start, span.start),
          }
        );
      },
      true,
    );
  };

  // Arrows move a task by time and by day, Shift with arrows changes its length.
  const onKeyDown = (event: KeyboardEvent, task: Task) => {
    const span = spanOf(task);
    const down = { ArrowUp: -SNAP, ArrowDown: SNAP }[event.key] ?? 0;
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0;
    if (!span || !task.date || (!down && !side)) return;
    event.preventDefault();
    const date = addDays(task.date, side);
    const minutes = span.end - span.start;
    if (!days.includes(date)) return;
    moveTask(task, {
      date,
      time: toTime(
        event.shiftKey ? span.start : snapStart(span.start + down, minutes),
      ),
      minutes: event.shiftKey
        ? snapLength(minutes + down, span.start)
        : minutes,
    });
  };

  const onEmptyClick = (event: MouseEvent) => {
    const spot = spotAt({ x: event.clientX, y: event.clientY });
    if (event.target !== event.currentTarget || !spot) return;
    newTask(spot.date, {
      time: toTime(slotAt(spot.minute)),
    });
  };

  const chips = (tasks: Task[], deadline = false) =>
    tasks.sort(byTime).map((task) => (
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
          <i role="img" aria-label="Срок:">
            <Icon name="flag" />
          </i>
        )}
        {deadline && task.due?.time} {task.title}
      </button>
    ));

  const current = now.getHours() * HOUR + now.getMinutes();
  const hours = Array.from(
    { length: (to - from) / HOUR },
    (_, i) => from / HOUR + i,
  );

  return (
    <>
      <div className="hours card" ref={scroller} data-drag-scroll>
        <div
          className="hours-grid"
          style={{ '--hours': hours.length } as CSSProperties}
        >
          <div className="hours-corner" />
          {days.map((date) => (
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
                to={date === today ? '/' : `/?day=${date}`}
                aria-label={dayAndMonth(date)}
                draggable={false}
              >
                {weekdayShort(date)}
                <b>{fromDay(date).getDate()}</b>
              </Link>
              {chips(tasksOn(planner, date).filter((task) => !task.time))}
              {chips(deadlinesOn(planner, date), true)}
            </div>
          ))}
          <div className="hours-scale" aria-hidden="true">
            {hours.map((hour) => (
              <span key={hour}>{hour}:00</span>
            ))}
          </div>
          <div
            className="hours-field"
            ref={field}
            data-zone="field"
            onClick={onEmptyClick}
          >
            {days.includes(today) && (
              <i
                className="hours-today"
                style={{ '--column': days.indexOf(today) } as CSSProperties}
              >
                {current >= from && current <= to && (
                  <i title="Сейчас" style={{ top: `${share(current)}%` }} />
                )}
              </i>
            )}
            {blocks.map(({ task, column, lane, lanes, ...span }) => (
              <button
                type="button"
                key={task.id}
                className="hours-task tinted"
                aria-label={`${task.title}, ${dayAndMonth(task.date ?? day)}, ${spanLabel(span)}`}
                data-drag=""
                data-done={task.done || undefined}
                data-moving={isDragged(task) || undefined}
                data-short={span.end - span.start < 45 || undefined}
                style={
                  {
                    ...color(DIRECTIONS[task.dir].color),
                    '--column': column,
                    '--lane': lane,
                    '--lanes': lanes,
                    top: `${share(span.start)}%`,
                    height: `${share(span.end) - share(span.start)}%`,
                  } as CSSProperties
                }
                onPointerDown={(event) => grab(event, task)}
                onKeyDown={(event) => onKeyDown(event, task)}
                onClick={() => editTask(task)}
              >
                <b>{task.title}</b>
                <small>{spanLabel(span)}</small>
                {isDragged(task) && clash && (
                  <em>
                    <Icon name="triangle-alert" />
                    {lengthLabel(clash.end - clash.start)}
                  </em>
                )}
                <i
                  data-edge=""
                  onPointerDown={(event) => resize(event, task)}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
      <section
        className="hours-inbox"
        aria-label="За неделю"
        data-zone="week"
        data-over={place && !place.date && place.week ? '' : undefined}
      >
        <h2>
          <Icon name="calendar-days" />
          За неделю
        </h2>
        {chips(tasksOfWeek(planner, monday))}
      </section>
      <section
        className="hours-inbox"
        aria-label="Без даты"
        data-zone="inbox"
        data-over={(place && !place.date && !place.week) || undefined}
      >
        <h2>
          <Icon name="inbox" />
          Без даты
        </h2>
        {chips(inboxTasks(planner).filter((task) => !task.done))}
      </section>
      <p className="muted week-tip">
        Тяните дела между днями и часами, нижний край меняет длительность. С
        клавиатуры: стрелки и Shift со стрелками.
      </p>
      {dragged && !onGrid && !dragged.resize && <TaskGhost {...dragged} />}
    </>
  );
}
