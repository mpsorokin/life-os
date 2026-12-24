import { DIRECTIONS, type Task } from '@/entities/planner/index.ts';
import { color } from '@/shared/ui/index.ts';
import { layoutDayLine } from '../model/dayLine.ts';
import './dayLine.css';

interface Props {
  tasks: Task[];
  now: Date;
  isToday: boolean;
}

const left = (share: number) => ({ left: `${share * 100}%` });

export default function DayLine({ tasks, now, isToday }: Props) {
  const line = layoutDayLine(tasks, now, isToday);
  if (line.events.length === 0) return null;
  return (
    <section className="card line">
      <div className="card-top">
        <h2>Линия дня</h2>
        {line.next && (
          <span>
            Дальше: {line.next.title}, {line.next.time}
          </span>
        )}
      </div>
      <div
        className="line-scroll"
        role="group"
        aria-label="Дела по времени"
        tabIndex={0}
      >
        <div className="line-track">
          <i className="line-past" style={{ width: `${line.past * 100}%` }} />
          {line.hours.map((hour) => (
            <span key={hour.label} className="line-hour" style={left(hour.at)}>
              {hour.label}
            </span>
          ))}
          {line.events.map(({ task, at, below }) => (
            <span
              key={task.id}
              className="line-event tinted"
              style={{ ...color(DIRECTIONS[task.dir].color), ...left(at) }}
              data-done={task.done || undefined}
              data-below={below || undefined}
            >
              <b>{task.title}</b>
              <i />
            </span>
          ))}
          {line.now !== null && (
            <i className="line-now" title="Сейчас" style={left(line.now)} />
          )}
        </div>
      </div>
    </section>
  );
}
