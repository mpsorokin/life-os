import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import {
  DIRECTIONS,
  lengthLabel,
  overlapsOf,
  slotAt,
  SNAP,
  snapLength,
  snapStart,
  spanLabel,
  spanOf,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import {
  editTask,
  lengthOnGrid,
  moveTask,
  newTask,
} from '@/features/edit-task/index.ts';
import {
  hourLabel,
  minuteOf,
  startDrag,
  toTime,
  useStoredValue,
  type DragPoint,
} from '@/shared/lib/index.ts';
import { color, DragGhost, Icon } from '@/shared/ui/index.ts';
import { isWide, laneFor, layoutRibbon } from '../model/ribbon.ts';
import './dayRibbon.css';

interface Props {
  tasks: Task[];
  day: string;
  now: Date;
  isToday: boolean;
  showNext: boolean; // name the next task next to the heading
}

type Mode = 'move' | 'start' | 'end';

interface Drag extends DragPoint {
  task: Task;
  start: number | null; // null: over the "no time" tray
  minutes: number;
}

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export default function DayRibbon(props: Props) {
  const { tasks, day, now, isToday, showNext } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const calendar = useStoredValue(calendarStore);
  const { step } = calendar;
  const ribbon = layoutRibbon(tasks, {
    start: calendar.shownFrom,
    end: calendar.shownTo,
  });
  const { from, to, hours, lanes, items, share } = ribbon;
  const current = minuteOf(now);
  const showNow = isToday && current >= from && current <= to;

  // While a task is dragged, everything shows the day as if it were dropped.
  const placed = drag
    ? tasks.map((task) =>
        task.id === drag.task.id
          ? {
              ...task,
              time: drag.start === null ? null : toTime(drag.start),
              minutes: drag.minutes,
            }
          : task,
      )
    : tasks;
  const overlaps = calendar.overlaps ? overlapsOf(placed) : [];
  const [overlap] = overlaps;
  const next =
    isToday && showNext
      ? items
          .filter((item) => !item.task.done && item.start >= current)
          .sort((a, b) => a.start - b.start)[0]
      : undefined;
  const untimed = tasks.filter((task) => !task.time && !task.done);

  // On a phone the ribbon is wider than the screen: start near the present.
  const focusAt = share(isToday ? current : 9 * 60) / 100;
  useEffect(() => {
    const box = scroller.current;
    if (box) box.scrollLeft = focusAt * box.scrollWidth - box.clientWidth / 3;
    // Only when the day changes, not every minute
    // oxlint-disable-next-line react/exhaustive-deps
  }, [day]);

  const minuteUnder = (box: Element, x: number) => {
    const rect = box.getBoundingClientRect();
    return ribbon.minuteAt((x - rect.left) / rect.width);
  };

  const grab = (event: PointerEvent, task: Task, mode: Mode) => {
    const box = track.current;
    if (!box) return;
    event.stopPropagation();
    const span = spanOf(task);
    const minutes = span ? span.end - span.start : lengthOnGrid(task);
    const minuteAt = (x: number) => minuteUnder(box, x);
    // Keep the grabbed spot under the pointer.
    const held = span && (mode === 'end' ? span.end : span.start);
    const offset = held === null ? SNAP : minuteAt(event.clientX) - held;

    const dragAt = (point: DragPoint): Drag => {
      const minute = minuteAt(point.x) - offset;
      if (span && mode === 'end')
        return {
          ...point,
          task,
          start: span.start,
          minutes: snapLength(minute - span.start, span.start, step),
        };
      if (span && mode === 'start') {
        const start = Math.min(
          snapStart(minute, step, from, to, step),
          span.end - step,
        );
        return { ...point, task, start, minutes: span.end - start };
      }
      const below = point.y > box.getBoundingClientRect().bottom;
      return {
        ...point,
        task,
        start: below ? null : snapStart(minute, minutes, from, to, step),
        minutes,
      };
    };
    startDrag(event, {
      onMove: (point) => setDrag(dragAt(point)),
      onEnd: (point) => {
        setDrag(null);
        if (!point) return;
        const { start, minutes: length } = dragAt(point);
        moveTask(task, {
          date: day,
          time: start === null ? null : toTime(start),
          minutes: length,
        });
      },
    });
  };

  // Arrows move a task, Shift with arrows changes its length.
  const onKeyDown = (event: KeyboardEvent, task: Task) => {
    const side = ARROWS[event.key];
    const span = spanOf(task);
    if (!side || !span) return;
    event.preventDefault();
    const minutes = span.end - span.start;
    moveTask(task, {
      date: day,
      time: toTime(
        event.shiftKey
          ? span.start
          : snapStart(span.start + side * step, minutes, 0, 24 * 60, step),
      ),
      minutes: event.shiftKey
        ? snapLength(minutes + side * step, span.start, step)
        : minutes,
    });
  };

  const onEmptyClick = (event: MouseEvent) => {
    if (event.target !== event.currentTarget) return;
    const minute = minuteUnder(event.currentTarget, event.clientX);
    newTask(day, { time: toTime(slotAt(minute)) });
  };

  const blocks = items.some((item) => item.task.id === drag?.task.id)
    ? items
    : drag && drag.start !== null
      ? [...items, { task: drag.task, start: 0, end: 0, wide: false, lane: 0 }]
      : items;

  return (
    <section className="ribbon" aria-label="Day line">
      <div className="ribbon-top">
        <h2>Day line</h2>
        {next && (
          <span className="ribbon-next">
            {next.task.title} in {lengthLabel(next.start - current)}
          </span>
        )}
      </div>
      <div className="ribbon-scroll" ref={scroller} data-drag-scroll>
        <div
          className="ribbon-track"
          ref={track}
          style={{ '--lanes': lanes } as CSSProperties}
          onClick={onEmptyClick}
        >
          {[...hours, to].map((hour) => (
            <span
              key={hour}
              className="ribbon-hour"
              style={{ left: `${share(hour)}%` }}
            >
              {hourLabel(hour)}
            </span>
          ))}
          {showNow && (
            <i
              className="ribbon-now"
              title="Now"
              style={{ left: `${share(current)}%` }}
            />
          )}
          {overlaps.map(({ first, second, start, end }) => (
            <span
              key={`${first.id}-${second.id}`}
              className="ribbon-overlap"
              style={{
                left: `${share(start)}%`,
                width: `${share(end) - share(start)}%`,
              }}
            >
              <b>{lengthLabel(end - start)}</b>
            </span>
          ))}
          {blocks.map(({ task, lane, ...was }) => {
            const moving = drag?.task.id === task.id;
            const span =
              moving && drag.start !== null
                ? { start: drag.start, end: drag.start + drag.minutes }
                : was;
            const wide = isWide(span);
            const text = (
              <>
                <b>{task.title}</b>
                <small>{spanLabel(span)}</small>
              </>
            );
            return (
              <button
                type="button"
                key={task.id}
                className="ribbon-task tinted"
                aria-label={`${task.title}, ${spanLabel(span)}`}
                aria-describedby="ribbon-help"
                data-drag=""
                data-done={task.done || undefined}
                data-moving={moving || undefined}
                data-away={(moving && drag.start === null) || undefined}
                style={
                  {
                    ...color(DIRECTIONS[task.dir].color),
                    left: `${share(span.start)}%`,
                    '--lane': moving
                      ? laneFor(span, lane, ribbon, task.id)
                      : lane,
                    '--length': share(span.end) - share(span.start),
                  } as CSSProperties
                }
                onPointerDown={(event) => grab(event, task, 'move')}
                onKeyDown={(event) => onKeyDown(event, task)}
                onClick={() => editTask(task)}
              >
                <span className="ribbon-block">
                  <i
                    data-edge="start"
                    onPointerDown={(event) => grab(event, task, 'start')}
                  />
                  {wide && <span className="ribbon-text">{text}</span>}
                  <i
                    data-edge="end"
                    onPointerDown={(event) => grab(event, task, 'end')}
                  />
                </span>
                {!wide && <span className="ribbon-text">{text}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="ribbon-tray"
        data-over={(drag && drag.start === null) || undefined}
      >
        <span>No time</span>
        {untimed.map((task) => (
          <button
            type="button"
            key={task.id}
            className="ribbon-chip tinted"
            style={color(DIRECTIONS[task.dir].color)}
            data-drag=""
            data-moving={drag?.task.id === task.id || undefined}
            onPointerDown={(event) => grab(event, task, 'move')}
            onClick={() => editTask(task)}
          >
            <i className="dot" />
            {task.title}
          </button>
        ))}
        <p id="ribbon-help">
          Drag a task to change its time and its edge to change its length. On
          the keyboard: arrows and Shift with arrows.
        </p>
      </div>
      {overlap && (
        <div className="ribbon-alert">
          <Icon name="triangle-alert" />
          <p>
            “{overlap.first.title}” and “{overlap.second.title}” overlap by{' '}
            {lengthLabel(overlap.end - overlap.start)}
          </p>
          <button
            type="button"
            onClick={() => {
              const end = spanOf(overlap.first)?.end ?? overlap.end;
              moveTask(overlap.second, {
                date: day,
                time: toTime(
                  snapStart(end + step / 2 - 1, step, 0, 24 * 60, step),
                ),
              });
            }}
          >
            Move apart
          </button>
        </div>
      )}
      {drag && drag.start === null && (
        <DragGhost
          x={drag.x}
          y={drag.y}
          tint={DIRECTIONS[drag.task.dir].color}
          title={drag.task.title}
          hint="no time"
        />
      )}
    </section>
  );
}
