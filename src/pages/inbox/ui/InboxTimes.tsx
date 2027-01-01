import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  currentPlanner,
  dueLabel,
  isPlaceFree,
  lengthLabel,
  suggestPlaces,
  type Place,
  type Planner,
  type Search,
  type Task,
} from '@/entities/planner/index.ts';
import { askToMove, whenLabel } from '@/features/edit-task/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, showToast } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  task: Task;
  now: Date;
  onMove: (place: Place) => void;
}

// Use the same calendar rules and last-minute availability check as Find time.
export default function InboxTimes({ planner, task, now, onMove }: Props) {
  const calendar = useStoredValue(calendarStore);
  const minutes = task.minutes ?? calendar.taskMinutes;
  const search: Search = {
    minutes,
    now: now.getTime(),
    buffer: calendar.buffer,
    step: calendar.step,
    shortest: calendar.shortest,
    allowedOn: (date) => availableOn(calendar, date).all,
  };
  const { list, isDueTight } = suggestPlaces(planner, task, search, 7);
  const choose = (place: Place) => {
    if (
      !isPlaceFree(currentPlanner(), task, place, {
        ...search,
        now: Date.now(),
      })
    ) {
      showToast('This time is no longer free.');
      return;
    }
    onMove({ ...place, minutes });
  };
  return (
    <aside className="card inbox-times" aria-label="Suggested times">
      <h2>{task.title}</h2>
      <p className="muted">
        {task.minutes ? '' : 'Estimate · '}
        {lengthLabel(minutes)}
        {task.due && ' · ' + dueLabel(task.due)}
      </p>
      <h3>Available times</h3>
      {list.slice(0, 3).map(({ place, why }) => (
        <button
          type="button"
          className="time-option"
          key={String(place.date) + place.time}
          onClick={() => choose(place)}
        >
          <Icon name="clock" />
          <span>
            <b>{whenLabel(place)}</b>
            <small>{why}</small>
          </span>
          <Icon name="plus" />
        </button>
      ))}
      {!list.length && (
        <p className="muted">
          {isDueTight
            ? 'No window before the deadline.'
            : 'No free window in the next seven days.'}
        </p>
      )}
      <button
        type="button"
        className="btn"
        onClick={() => askToMove({ id: task.id })}
      >
        More scheduling options
      </button>
    </aside>
  );
}
