import { Link } from 'react-router';
import {
  changeWithUndo,
  finishCountdown,
  openEvents,
  percentOf,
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
import { Icon, IconButton, ShareBar } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  today: string;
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
  const days = daysBetween(today, event.date);
  const passed = days < 0;
  const ready = passed ? null : readinessOf(planner, event, today);
  const others = openEvents(planner).filter(({ id }) => id !== event.id);
  const { milestone, link } = event;
  const share = ready?.total ? ready.done / ready.total : null;
  const milestonePath =
    milestone && link ? pathTo.goal(link.id, event.id) : null;
  return (
    <section className="card countdown" aria-label="Countdown">
      <div className="countdown-head">
        <div className="countdown-days" aria-hidden="true">
          {days === 0 ? (
            'Today'
          ) : (
            <>
              <b>{Math.abs(days)}</b>
              {Math.abs(days) === 1 ? 'day' : 'days'}
              {passed && ' ago'}
            </>
          )}
        </div>
        <div>
          <h2>
            {days === 0 && <span className="sr-only">Today: </span>}
            {event.title}
            {days !== 0 && (
              <span className="sr-only">
                {passed
                  ? ` was ${counted(-days, 'day')} ago`
                  : ` in ${counted(days, 'day')}`}
              </span>
            )}
          </h2>
          <time dateTime={event.date}>
            {fullDate(event.date)}
            {event.time && `, ${timeLabel(event.time)}`}
          </time>
        </div>
        {!milestonePath && (
          <IconButton
            icon={passed ? 'calendar-clock' : 'pencil'}
            label={`${passed ? 'Move' : 'Change'}: ${event.title}`}
            title={passed ? 'Move' : 'Change'}
            onClick={() => editCountdown(event)}
          />
        )}
      </div>
      {(milestonePath || ready) && (
        <div className="countdown-source">
          {milestonePath ? (
            <Link to={milestonePath}>
              Open the milestone <Icon name="arrow-right" />
            </Link>
          ) : (
            ready && (
              <Link to={pathTo[ready.kind](ready.id)}>
                Open {ready.title} <Icon name="arrow-right" />
              </Link>
            )
          )}
          {share !== null && <b>{percentOf(share)}%</b>}
        </div>
      )}
      {share !== null && <ShareBar share={share} />}
      {ready &&
        (ready.perDay === null ? (
          <p>
            {milestone && `${ready.title} · `}
            {paceOf(event, ready, today)}
          </p>
        ) : (
          <details key={event.id}>
            <summary>
              {counted(ready.left, link?.kind === 'project' ? 'task' : 'step')}{' '}
              left · {ready.perDay} a day
              <Icon name="chevron-down" />
            </summary>
            <p>
              {ready.title}: {ready.done} of {ready.total} done.{' '}
              {paceOf(event, ready, today)}
            </p>
          </details>
        ))}
      {passed && (
        <div className="pills countdown-actions">
          <button
            type="button"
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
            <Icon name="check" /> Complete
          </button>
          {!milestone && (
            <button
              type="button"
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
      )}
      {others.length > 0 && (
        <ul className="event-list" aria-label="Other events">
          {others.map((other) => (
            <li key={other.id}>
              {other.milestone && other.link ? (
                <Link to={pathTo.goal(other.link.id, other.id)}>
                  <b>{other.title}</b>
                  <span>
                    {dayAndMonth(other.date)}
                    <Icon name="chevron-right" />
                  </span>
                </Link>
              ) : (
                <button type="button" onClick={() => editCountdown(other)}>
                  <b>{other.title}</b>
                  <span>
                    {dayAndMonth(other.date)}
                    <Icon name="chevron-right" />
                  </span>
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
