import { Link } from 'react-router';
import {
  changeWithUndo,
  finishCountdown,
  openEvents,
  readinessOf,
  removeCountdown,
  shownCountdown,
  reachMilestone,
  type ComingEvent as CountdownEvent,
  type Planner,
  type Readiness,
} from '@/entities/planner/index.ts';
import {
  editCountdown,
  newCountdown,
} from '@/features/edit-countdown/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  dayAndMonth,
  daysBetween,
  fullDate,
  timeLabel,
  WEEKDAY_LABELS,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  today: string;
}

function headline({ title, date }: CountdownEvent, today: string): string {
  const left = daysBetween(today, date);
  if (left === 0) return `Today: ${title}`;
  return left > 0
    ? `${title} in ${counted(left, 'day')}`
    : `${title} was ${counted(-left, 'day')} ago`;
}

// Which days are counted, so that the pace can be checked
function countedDays({ date, days }: CountdownEvent, today: string): string {
  const last = addDays(date, -1);
  const period =
    last === today ? 'today only' : `from today to ${dayAndMonth(last)}`;
  return days.length === 7
    ? period
    : `${period}, ${days.map((day) => WEEKDAY_LABELS[day - 1]).join(', ')}`;
}

function paceOf(
  event: CountdownEvent,
  { left, total, days, perDay }: Readiness,
  today: string,
): string {
  const what = event.link?.kind === 'project' ? 'task' : 'step';
  if (total === 0)
    return what === 'task'
      ? 'There are no tasks yet, apart from repeating ones.'
      : 'There are no steps yet.';
  if (left === 0) return 'Everything is ready.';
  if (perDay === null)
    return `${counted(left, what)} left and no days to prepare. Move the date or cut the plan.`;
  return `${counted(left, what)} left: about ${perDay} a day over ${counted(days, 'day')}, ${countedDays(event, today)}.`;
}

// Without events the card stays off Today (TodayPage.tsx).
export default function Countdown({ planner, today }: Props) {
  const event = shownCountdown(planner);
  if (!event) return null;
  const passed = event.date < today;
  const ready = passed ? null : readinessOf(planner, event, today);
  const others = openEvents(planner).filter(({ id }) => id !== event.id);
  const { milestone, link } = event;
  return (
    <section className="note" aria-label="Countdown">
      <p className="hand">{headline(event, today)}</p>
      <p>
        {fullDate(event.date)}
        {event.time && `, ${timeLabel(event.time)}`}
      </p>
      {ready && (
        <p>
          {ready.title}
          {ready.total > 0 &&
            `: ${ready.done} of ${ready.total} done, ${Math.round((ready.done / ready.total) * 100)}%`}
          . {paceOf(event, ready, today)}
        </p>
      )}
      <div className="note-actions">
        {passed && (
          <button
            type="button"
            className="link-button"
            onClick={() =>
              changeWithUndo(
                (p) =>
                  milestone && link
                    ? reachMilestone(p, link.id, event.id, today)
                    : finishCountdown(p, event.id),
                `“${event.title}” completed`,
              )
            }
          >
            Complete
          </button>
        )}
        {milestone && link ? (
          <Link className="link-button" to={pathTo.goal(link.id, event.id)}>
            Open the milestone
          </Link>
        ) : (
          <button
            type="button"
            className="link-button"
            aria-label={`${passed ? 'Move' : 'Change'}: ${event.title}`}
            onClick={() => editCountdown(event)}
          >
            {passed ? 'Move' : 'Change'}
          </button>
        )}
        {ready && !milestone && (
          <Link className="link-button" to={pathTo[ready.kind](ready.id)}>
            Open {ready.title}
          </Link>
        )}
        {passed && !milestone && (
          <button
            type="button"
            className="link-button"
            onClick={() =>
              changeWithUndo(
                (p) => removeCountdown(p, event.id),
                `Countdown “${event.title}” deleted`,
              )
            }
          >
            Delete
          </button>
        )}
      </div>
      {others.length > 0 && (
        <ul className="event-list" aria-label="Other events">
          {others.map((other) => (
            <li key={other.id}>
              {other.milestone && other.link ? (
                <Link to={pathTo.goal(other.link.id, other.id)}>
                  <b>{other.title}</b>
                  <span>{dayAndMonth(other.date)}</span>
                </Link>
              ) : (
                <button type="button" onClick={() => editCountdown(other)}>
                  <b>{other.title}</b>
                  <span>{dayAndMonth(other.date)}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="add" onClick={() => newCountdown(today)}>
        <Icon name="plus" />
        Add an event
      </button>
    </section>
  );
}
