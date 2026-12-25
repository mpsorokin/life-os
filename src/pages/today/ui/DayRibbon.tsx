import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import {
  DIRECTIONS,
  lengthLabel,
  overlapsOf,
  slotAt,
  snapStart,
  spanOf,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import { moveTask, newTask } from '@/features/edit-task/index.ts';
import {
  hourLabel,
  minuteOf,
  toTime,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { DragGhost, Icon } from '@/shared/ui/index.ts';
import { laneFor, layoutRibbon } from '../model/ribbon.ts';
import { minuteUnder, useRibbonDrag } from '../model/useRibbonDrag.ts';
import RibbonBlock from './RibbonBlock.tsx';
import RibbonTray from './RibbonTray.tsx';
import './dayRibbon.css';

interface Props {
  tasks: Task[];
  day: string;
  now: Date;
  isToday: boolean;
  showNext: boolean; // name the next task next to the heading
}

export default function DayRibbon(props: Props) {
  const { tasks, day, now, isToday, showNext } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  const calendar = useStoredValue(calendarStore);
  const { step } = calendar;
  const ribbon = layoutRibbon(tasks, {
    start: calendar.shownFrom,
    end: calendar.shownTo,
  });
  const { drag, grab } = useRibbonDrag({ day, ribbon, step, track });
  const { from, to, hours, lanes, items, share } = ribbon;
  const current = minuteOf(now);
  const showNow = isToday && current >= from && current <= to;
  const away = drag !== null && drag.place.start === null;

  // While a task is dragged, everything shows the day as if it were dropped.
  const placed = drag
    ? tasks.map((task) =>
        task.id === drag.task.id
          ? {
              ...task,
              time: drag.place.start === null ? null : toTime(drag.place.start),
              minutes: drag.place.minutes,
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

  // On a phone the ribbon is wider than the screen: start near the present.
  const focusAt = share(isToday ? current : 9 * 60) / 100;
  useEffect(() => {
    const box = scroller.current;
    if (box) box.scrollLeft = focusAt * box.scrollWidth - box.clientWidth / 3;
    // Only when the day changes, not every minute
    // oxlint-disable-next-line react/exhaustive-deps
  }, [day]);

  const onEmptyClick = (event: MouseEvent) => {
    if (event.target !== event.currentTarget) return;
    const minute = minuteUnder(ribbon, event.currentTarget, event.clientX);
    newTask(day, { time: toTime(slotAt(minute)) });
  };

  const blocks =
    !drag || away || items.some((item) => item.task.id === drag.task.id)
      ? items
      : [...items, { task: drag.task, start: 0, end: 0, wide: false, lane: 0 }];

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
              moving && drag.place.start !== null
                ? {
                    start: drag.place.start,
                    end: drag.place.start + drag.place.minutes,
                  }
                : was;
            return (
              <RibbonBlock
                key={task.id}
                task={task}
                day={day}
                span={span}
                lane={moving ? laneFor(span, lane, ribbon, task.id) : lane}
                ribbon={ribbon}
                step={step}
                moving={moving}
                away={moving && away}
                onGrab={grab}
              />
            );
          })}
        </div>
      </div>
      <RibbonTray
        tasks={tasks.filter((task) => !task.time && !task.done)}
        over={away}
        movingId={drag?.task.id}
        onGrab={grab}
      />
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
      {drag && away && (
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
