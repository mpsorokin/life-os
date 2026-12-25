import {
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { minuteOf, weekOf } from '@/shared/lib/index.ts';
import type { HourScale } from '../model/schedule.ts';
import { spotAt, type Spot } from './hourPlaces.ts';

interface Props {
  label: string;
  field: RefObject<HTMLDivElement | null>;
  day: string;
  now: Date;
  today: string;
  scale: HourScale;
  openAt: number; // the minute at the top when the week opens
  head: (day: string, column: number) => ReactNode;
  onAdd: (spot: Spot) => void; // a click on an empty place
  children: ReactNode; // blocks placed with blockStyle()
}

// A week by the hour. The blocks lie in one layer over the columns, so a dragged
// one glides between days instead of being drawn again. Styles: app/styles/hours.css
export function HourGrid(props: Props) {
  const { field, day, now, today, scale, openAt } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const days = weekOf(day);
  const current = minuteOf(now);

  useEffect(() => {
    const box = scroller.current;
    const grid = field.current;
    if (!box || !grid) return;
    box.scrollTop = (grid.clientHeight * scale.share(openAt)) / 100;
    box.scrollLeft = (grid.clientWidth / 7) * days.indexOf(day);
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
        style={{ '--hours': scale.hours.length } as CSSProperties}
      >
        <div className="hours-corner" />
        {days.map(props.head)}
        <div className="hours-scale" aria-hidden="true">
          {scale.hours.map((hour) => (
            <span key={hour}>{hour / 60}:00</span>
          ))}
        </div>
        <div
          className="hours-field"
          ref={field}
          data-zone="field"
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const point = { x: event.clientX, y: event.clientY };
            const spot = spotAt(event.currentTarget, day, scale, point);
            if (spot) props.onAdd(spot);
          }}
        >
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
