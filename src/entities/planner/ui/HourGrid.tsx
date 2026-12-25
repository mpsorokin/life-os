import {
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { DAY, hourLabel, minuteIn } from '@/shared/lib/index.ts';
import type { HourScale, Span } from '../model/tasks/schedule.ts';
import { spotAt, type Spot } from './hourPlaces.ts';
import './hourGrid.css';

interface Props {
  label: string;
  field: RefObject<HTMLDivElement | null>;
  days: string[]; // the columns
  day: string; // the selected one
  now: Date;
  today: string;
  scale: HourScale;
  openAt: number; // the minute at the top when the week opens
  head: (day: string, column: number) => ReactNode;
  offHours?: (day: string) => Span[]; // shaded, not for work
  onAdd: (spot: Spot) => void; // a click on an empty place
  children: ReactNode; // blocks placed with blockStyle()
}

// The days of a week by the hour. The blocks lie in one layer over the columns, so a dragged
// one glides between days instead of being drawn again.
export function HourGrid(props: Props) {
  const { field, days, day, now, today, scale, openAt } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const current = minuteIn(today, now);

  useEffect(() => {
    const box = scroller.current;
    const grid = field.current;
    if (!box || !grid) return;
    box.scrollTop = (grid.clientHeight * scale.share(openAt)) / 100;
    box.scrollLeft = (grid.clientWidth / days.length) * days.indexOf(day);
    // Only when the week changes
    // oxlint-disable-next-line react/exhaustive-deps
  }, [days[0]]);

  return (
    <section
      className="hours card"
      aria-label={props.label}
      ref={scroller}
      data-drag-scroll
    >
      <div
        className="hours-grid"
        style={
          {
            '--hours': scale.hours.length,
            '--days': days.length,
          } as CSSProperties
        }
      >
        <div className="hours-corner" />
        {days.map(props.head)}
        <div className="hours-scale" aria-hidden="true">
          {scale.hours.map((hour) => (
            <span key={hour}>
              {hourLabel(hour)}
              {hour === DAY && <small>next day</small>}
            </span>
          ))}
        </div>
        <div
          className="hours-field"
          ref={field}
          data-zone="field"
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const point = { x: event.clientX, y: event.clientY };
            const spot = spotAt(event.currentTarget, days, scale, point);
            if (spot) props.onAdd(spot);
          }}
        >
          {props.offHours &&
            days.flatMap((date, column) =>
              (props.offHours?.(date) ?? []).map(({ start, end }) => {
                const top = scale.share(Math.max(start, scale.from));
                const bottom = scale.share(
                  end === DAY ? scale.to : Math.min(end, scale.to),
                );
                return (
                  <i
                    key={`${date}-${start}`}
                    className="hours-off"
                    style={
                      {
                        '--column': column,
                        top: `${top}%`,
                        height: `${Math.max(0, bottom - top)}%`,
                      } as CSSProperties
                    }
                  />
                );
              }),
            )}
          {days.includes(today) && (
            <i
              className="hours-today"
              style={{ '--column': days.indexOf(today) } as CSSProperties}
            >
              {current >= scale.from && current <= scale.to && (
                <i title="Now" style={{ top: `${scale.share(current)}%` }} />
              )}
            </i>
          )}
          {props.children}
        </div>
      </div>
    </section>
  );
}
