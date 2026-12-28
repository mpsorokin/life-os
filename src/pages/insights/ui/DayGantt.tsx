import type { CSSProperties } from 'react';
import { spanLabel, type Planner } from '@/entities/planner/index.ts';
import {
  counted,
  hourLabel,
  timeLabel,
  toTime,
  type Span,
} from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { areaLook, areaOf, ofTask, UNASSIGNED } from '../model/areas.ts';
import type { DayReport } from '../model/day.ts';
import { dayGantt, type GanttRow } from '../model/gantt.ts';
import './gantt.css';

const NAMED = 2; // more hours than that are only counted
const PHONE_HOURS = 5; // as many names of hours fit a phone

const spansLabel = (spans: Span[]) =>
  spans.length > NAMED
    ? counted(spans.length, 'time')
    : spans.map(spanLabel).join(' and ');

// What the row shows, in words
const rowLabel = ({ plan, spent, focus, done }: GanttRow) =>
  [
    plan && `planned ${spanLabel(plan)}`,
    spent.length > 0 && `spent ${spansLabel(spent)}`,
    focus.length > 0 && `focus ${spansLabel(focus)}`,
    done !== undefined && `done at ${timeLabel(toTime(done))}`,
  ]
    .filter(Boolean)
    .join(', ');

// The tasks of the day by the hour: when they were planned, worked on and done
export default function DayGantt({
  planner,
  day,
  report,
}: {
  planner: Planner;
  day: string;
  report: DayReport;
}) {
  const { rows, missing, hours, share } = dayGantt(report, day);
  const place = ({ start, end }: Span) => ({
    left: `${share(start)}%`,
    width: `${share(end) - share(start)}%`,
  });
  const lookOf = ({ item }: GanttRow) =>
    areaLook(planner, item ? areaOf(planner, ofTask(item.task)) : UNASSIGNED);
  const step = Math.ceil(hours.length / PHONE_HOURS);
  const has = (test: (row: GanttRow) => boolean) => rows.some(test);

  return (
    <section className="card gantt" aria-label="Day by the hour">
      <h2>Day by the hour</h2>
      {rows.length === 0 ? (
        <p className="muted">
          Nothing on this day has an hour yet. A task gets here once it has a
          time, is tracked or done.
        </p>
      ) : (
        <>
          <p className="legend">
            {has(({ plan }) => plan !== null) && (
              <span>
                <i data-plan="" />
                Planned
              </span>
            )}
            {has(({ spent }) => spent.length > 0) && (
              <span>
                <i />
                Spent
              </span>
            )}
            {has(({ focus }) => focus.length > 0) && (
              <span>
                <i data-line="" />
                Focus
              </span>
            )}
            {has(({ done }) => done !== undefined) && (
              <span>
                <Icon name="check" />
                Done
              </span>
            )}
          </p>
          <div
            className="gantt-chart"
            style={{ '--hours': hours.length } as CSSProperties}
          >
            <div className="gantt-hours" aria-hidden="true">
              {hours.map((hour, i) => (
                <span
                  key={hour}
                  style={{ left: `${share(hour)}%` }}
                  data-minor={i % step > 0 || undefined}
                >
                  {hourLabel(hour)}
                </span>
              ))}
            </div>
            <ul>
              {rows.map((row) => (
                <li
                  key={row.item?.task.id ?? ''}
                  className="tinted"
                  style={color(lookOf(row).color)}
                >
                  <p>
                    <b className="row-title">
                      {row.item?.task.title ?? 'Time without a task'}
                    </b>
                    <small>{rowLabel(row)}</small>
                  </p>
                  <div className="gantt-row" aria-hidden="true">
                    {row.plan && <i data-plan="" style={place(row.plan)} />}
                    {row.spent.map((span) => (
                      <i key={span.start} style={place(span)} />
                    ))}
                    {row.focus.map((span) => (
                      <i key={span.start} data-focus="" style={place(span)} />
                    ))}
                    {row.done !== undefined && (
                      <span style={{ left: `${share(row.done)}%` }}>
                        <Icon name="check" />
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {rows.length > 0 && missing > 0 && (
        <p className="muted">
          Without an hour, not in the chart: {counted(missing, 'task')}.
        </p>
      )}
    </section>
  );
}
