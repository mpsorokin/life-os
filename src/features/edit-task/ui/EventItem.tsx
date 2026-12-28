import {
  DIRECTIONS,
  EVENT_KINDS,
  eventLabel,
  findProject,
  type CalendarEvent,
  type Planner,
} from '@/entities/planner/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { editEvent, EVENT_ICONS } from '../model.ts';

interface Props {
  planner: Planner;
  event: CalendarEvent;
  day: string; // of the list it stands in
}

// A row among the tasks of a day. There is nothing to tick off.
export function EventItem({ planner, event, day }: Props) {
  return (
    <li
      className="task task-event tinted"
      style={color(DIRECTIONS[event.dir].color)}
    >
      <span className="event-icon">
        <Icon name={EVENT_ICONS[event.kind]} />
      </span>
      <button
        type="button"
        className="task-title"
        onClick={() => editEvent(event)}
      >
        <b className="row-title">{event.title}</b>
        <span className="row-note">
          {[
            eventLabel(event, day),
            findProject(planner, event.project)?.name ??
              EVENT_KINDS[event.kind],
          ].join(', ')}
        </span>
      </button>
    </li>
  );
}
