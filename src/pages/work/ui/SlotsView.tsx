import { useRef } from 'react';
import {
  blockStyle,
  daySpan,
  HourGrid,
  hourScale,
  laneOut,
  lengthLabel,
  slotAt,
  spanLabel,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import {
  dayAndMonth,
  fromDay,
  timeLabel,
  toDay,
  toTime,
  weekdayShort,
  weekOf,
} from '@/shared/lib/index.ts';

interface Props {
  entries: TimeEntry[]; // the running one too
  day: string;
  now: Date;
  nameOf: (project: string | null) => string;
  colorOf: (project: string | null) => string;
  onOpen: (entry: TimeEntry) => void;
  onAdd: (date: string, from: string, to: string) => void;
}

// Tracked time on a grid of days and hours
export default function SlotsView(props: Props) {
  const { entries, day, now, nameOf, colorOf } = props;
  const today = toDay(now); // tracked time keeps its real dates
  const field = useRef<HTMLDivElement>(null);

  // An entry over midnight takes a slot on both days.
  const days = weekOf(day);
  const slots = days.map((date, column) =>
    laneOut(
      entries.flatMap((entry) => {
        const span = daySpan(entry, date, now.getTime());
        return span ? [{ entry, date, column, ...span }] : [];
      }),
    ),
  );
  const all = slots.flat();
  const scale = hourScale(all);

  return (
    <HourGrid
      label="Time by the hour"
      field={field}
      days={days}
      day={day}
      now={now}
      today={today}
      scale={scale}
      // Just above the first entry
      openAt={Math.min(9 * 60, ...all.map((slot) => slot.start)) - 30}
      onAdd={({ date, minute }) => {
        const start = slotAt(minute);
        props.onAdd(date, toTime(start), toTime(start + 60));
      }}
      head={(date, column) => {
        const total = (slots[column] ?? []).reduce(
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
      }}
    >
      {all.map((slot) => {
        const { entry, date } = slot;
        const title = entry.note || nameOf(entry.project);
        const running = entry.end === null;
        const when = running
          ? `${timeLabel(toTime(slot.start))}, running`
          : spanLabel(slot);
        return (
          <button
            type="button"
            key={`${entry.id}-${date}`}
            className="hours-task tinted"
            aria-label={`${title}, ${dayAndMonth(date)}, ${when}`}
            data-short={slot.end - slot.start < 45 || undefined}
            disabled={running}
            style={blockStyle(colorOf(entry.project), scale, slot)}
            onClick={() => props.onOpen(entry)}
          >
            <b>{title}</b>
            <small>{when}</small>
          </button>
        );
      })}
    </HourGrid>
  );
}
