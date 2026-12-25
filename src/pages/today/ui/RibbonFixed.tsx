import type { CSSProperties } from 'react';
import {
  DIRECTIONS,
  EVENT_KINDS,
  eventLabel,
  lengthLabel,
  spanOn,
  type HourScale,
} from '@/entities/planner/index.ts';
import {
  editEvent,
  editTask,
  EVENT_ICONS,
} from '@/features/edit-task/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import type { RibbonEntry } from '../model/ribbon.ts';

interface Props {
  entry: RibbonEntry;
  day: string;
  scale: HourScale;
  filled: number; // minutes of a block that have tasks in them
}

// What stands on the ribbon and is not dragged: a meeting, a block, a reminder or
// a task that belongs to the next morning
export default function RibbonFixed({ entry, day, scale, filled }: Props) {
  const { title, event, task, start, end, wide, lane } = entry;
  const { share } = scale;
  const when = event ? eventLabel(event, day) : spanOn(day, entry);
  const about = [
    when,
    filled > 0 &&
      `${lengthLabel(filled)} of ${lengthLabel(end - start)} filled`,
  ]
    .filter(Boolean)
    .join(', ');
  const text = (
    <span className="ribbon-text">
      <b>{title}</b>
      <small>{about}</small>
    </span>
  );
  return (
    <button
      type="button"
      className="ribbon-task tinted"
      aria-label={`${title}, ${about}, ${event ? EVENT_KINDS[event.kind].toLowerCase() : 'of the next day'}`}
      data-kind={event?.kind ?? 'next'}
      style={
        {
          ...color(DIRECTIONS[(event ?? task).dir].color),
          left: `${share(start)}%`,
          '--lane': lane,
          '--length': share(end) - share(start),
        } as CSSProperties
      }
      onClick={() => (event ? editEvent(event) : editTask(task))}
    >
      {event?.kind === 'reminder' ? (
        <Icon name={EVENT_ICONS.reminder} />
      ) : (
        <span className="ribbon-block">{wide && text}</span>
      )}
      {!wide && text}
    </button>
  );
}
