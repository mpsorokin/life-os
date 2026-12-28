import {
  entryMinutes,
  findProject,
  lengthLabel,
  sumMinutes,
  type Planner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { runningName, startTracking } from '@/features/track-time/index.ts';
import { clockOf, groupBy, shortDate, timeLabel } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  entries: TimeEntry[];
  nameOf: (project: string | null) => string;
  colorOf: (project: string | null) => string;
  onEdit: (entry: TimeEntry) => void;
  onAdd: () => void;
}

// Tracked time day by day
export default function EntryList(props: Props) {
  const { planner, entries, nameOf, colorOf, onEdit, onAdd } = props;
  const running = runningName(planner);
  const stops = running === null ? '' : `, “${running}” stops`;
  const again = (entry: TimeEntry) =>
    startTracking({
      project: findProject(planner, entry.project)?.id ?? null,
      note: entry.note,
      task: entry.task,
    });
  return (
    <section className="card time-list" aria-label="Entries">
      <div className="card-top">
        <h2>Entries</h2>
        <button type="button" className="add" onClick={onAdd}>
          <Icon name="plus" />
          Add by hand
        </button>
      </div>
      {entries.length === 0 && (
        <p className="muted">No entries for this time.</p>
      )}
      {[...groupBy(entries, (entry) => entry.date)].map(([date, list]) => (
        <div key={date} className="time-day">
          <h3>
            {shortDate(date)}
            <span>{lengthLabel(sumMinutes(list))}</span>
          </h3>
          <ul>
            {list.map((entry) => {
              const title = entry.note || nameOf(entry.project);
              return (
                <li
                  key={entry.id}
                  className="tinted"
                  style={color(colorOf(entry.project))}
                >
                  <button
                    type="button"
                    className="time-entry"
                    onClick={() => onEdit(entry)}
                  >
                    <b>{title}</b>
                    <span>
                      <i className="dot" />
                      {nameOf(entry.project)}
                      {entry.invoice && ', billed'}
                    </span>
                  </button>
                  <span className="time-span">
                    <b>{lengthLabel(entryMinutes(entry))}</b>
                    {timeLabel(clockOf(entry.start))}–
                    {timeLabel(clockOf(entry.end ?? entry.start))}
                  </span>
                  <button
                    type="button"
                    className="icon-button"
                    title={`Continue${stops}`}
                    aria-label={`Continue: ${title}${stops}`}
                    onClick={() => again(entry)}
                  >
                    <Icon name="play" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
