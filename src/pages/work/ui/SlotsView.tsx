import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import {
  daySpan,
  laneOut,
  lengthLabel,
  slotAt,
  spanLabel,
  toTime,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import {
  dayAndMonth,
  fromDay,
  weekdayShort,
  weekOf,
} from '@/shared/lib/index.ts';
import { color } from '@/shared/ui/index.ts';

const HOUR = 60;
const FIRST = 7;
const LAST = 23;

interface Props {
  entries: TimeEntry[]; // the running one too
  day: string;
  today: string;
  now: Date;
  nameOf: (project: string | null) => string;
  colorOf: (project: string | null) => string;
  onOpen: (entry: TimeEntry) => void;
  onAdd: (date: string, from: string, to: string) => void;
}

// Tracked time on a grid of days and hours
export default function SlotsView(props: Props) {
  const { entries, day, today, now, nameOf, colorOf } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const days = weekOf(day);

  // An entry over midnight takes a slot on both days.
  const slots = days.map((date) =>
    laneOut(
      entries.flatMap((entry) => {
        const span = daySpan(entry, date, now.getTime());
        return span ? [{ entry, ...span }] : [];
      }),
    ),
  );
  const all = slots.flat();
  const from =
    Math.min(FIRST, ...all.map((s) => Math.floor(s.start / HOUR))) * HOUR;
  const to = Math.max(LAST, ...all.map((s) => Math.ceil(s.end / HOUR))) * HOUR;
  const share = (minute: number) => ((minute - from) / (to - from)) * 100;
  const hours = Array.from(
    { length: (to - from) / HOUR },
    (_, i) => from / HOUR + i,
  );
  const current = now.getHours() * HOUR + now.getMinutes();
  const earliest = Math.min(9 * HOUR, ...all.map((slot) => slot.start));

  // Open at the first entry, on a phone at the chosen day too.
  useEffect(() => {
    const box = scroller.current;
    const grid = field.current;
    if (!box || !grid) return;
    box.scrollTop =
      (grid.clientHeight * (earliest - HOUR / 2 - from)) / (to - from);
    box.scrollLeft = (grid.clientWidth / 7) * days.indexOf(day);
    // Only when the week changes
    // oxlint-disable-next-line react/exhaustive-deps
  }, [days[0]]);

  const onEmptyClick = (event: MouseEvent) => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const column = Math.floor(((event.clientX - rect.left) / rect.width) * 7);
    const start = slotAt(
      from + ((event.clientY - rect.top) / rect.height) * (to - from),
    );
    const date = days[Math.min(Math.max(column, 0), 6)] ?? day;
    props.onAdd(date, toTime(start), toTime(start + HOUR));
  };

  return (
    <section className="hours card" ref={scroller} aria-label="Время по часам">
      <div
        className="hours-grid"
        style={{ '--hours': hours.length } as CSSProperties}
      >
        <div className="hours-corner" />
        {days.map((date, i) => {
          const total = (slots[i] ?? []).reduce(
            (sum, slot) => sum + slot.end - slot.start,
            0,
          );
          return (
            <div
              key={date}
              className="hours-head slots-head"
              data-today={date === today || undefined}
            >
              <span>
                {weekdayShort(date)}
                <b>{fromDay(date).getDate()}</b>
              </span>
              <small>{total > 0 && lengthLabel(total)}</small>
            </div>
          );
        })}
        <div className="hours-scale" aria-hidden="true">
          {hours.map((hour) => (
            <span key={hour}>{hour}:00</span>
          ))}
        </div>
        <div className="hours-field" ref={field} onClick={onEmptyClick}>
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
          {slots.flatMap((list, column) =>
            list.map(({ entry, lane, lanes, ...span }) => {
              const title = entry.note || nameOf(entry.project);
              const running = entry.end === null;
              const when = running
                ? `${toTime(span.start)}, идёт`
                : spanLabel(span);
              return (
                <button
                  type="button"
                  key={`${entry.id}-${column}`}
                  className="hours-task tinted"
                  aria-label={`${title}, ${dayAndMonth(days[column] ?? day)}, ${when}`}
                  data-short={span.end - span.start < 45 || undefined}
                  disabled={running}
                  style={
                    {
                      ...color(colorOf(entry.project)),
                      '--column': column,
                      '--lane': lane,
                      '--lanes': lanes,
                      top: `${share(span.start)}%`,
                      height: `${share(span.end) - share(span.start)}%`,
                    } as CSSProperties
                  }
                  onClick={() => props.onOpen(entry)}
                >
                  <b>{title}</b>
                  <small>{when}</small>
                </button>
              );
            }),
          )}
        </div>
      </div>
    </section>
  );
}
