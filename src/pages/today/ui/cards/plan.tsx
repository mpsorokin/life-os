// Cards about what comes next: tasks, deadlines, the inbox
import { Link } from 'react-router';
import {
  deadlinesUntil,
  eventsOn,
  inboxTasks,
  lengthLabel,
  sortInbox,
  startOn,
  tasksOn,
} from '@/entities/planner/index.ts';
import { editEvent, editTask } from '@/features/edit-task/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { addDays, counted, minuteIn, shortDate } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { comingDays, nextTimed } from '../../model/cards.ts';
import type { CardProps } from './props.ts';
import TaskList from './TaskList.tsx';

const SHOWN = 3;

// On the page of another day it has to be clear where the period starts.
const periodLabel = (days: number, { day, today }: CardProps) =>
  day === today ? `next ${days} days` : `${days} days from today`;

// Only on the page of today: elsewhere “in 2 hours” has nothing to refer to.
export function NextUp({ planner, today, now }: CardProps) {
  const minute = minuteIn(today, now);
  const next = nextTimed(planner, today, minute);
  const when = !next
    ? null
    : next.day === today
      ? next.start === minute
        ? 'now'
        : `in ${lengthLabel(next.start - minute)}`
      : next.day === addDays(today, 1)
        ? 'tomorrow'
        : shortDate(next.day);
  return (
    <section className="card" aria-label="Next up">
      <h2>Next up</h2>
      {next ? (
        <button
          type="button"
          className="next-up"
          onClick={() =>
            next.event ? editEvent(next.event) : editTask(next.task)
          }
        >
          <b>{when}</b>
          <span>
            {startOn(next.day, next.start)}, {next.title}
          </span>
        </button>
      ) : (
        <p className="muted">Nothing with a time in the next two weeks.</p>
      )}
    </section>
  );
}

export function ComingUp(props: CardProps) {
  const { planner, today, now, card } = props;
  const { days = 7 } = card;
  const coming = comingDays(planner, today, days);
  return (
    <section className="card" aria-label="Coming up">
      <div className="card-top">
        <h2>Coming up</h2>
        <span>{periodLabel(days, props)}</span>
      </div>
      {coming.length === 0 && (
        <p className="muted">Nothing is planned for these days.</p>
      )}
      {coming.map(({ day, tasks, events }) => (
        <section className="coming-day" key={day} aria-label={shortDate(day)}>
          <h3>
            <Link to={pathTo.day(day, today)}>{shortDate(day)}</Link>
          </h3>
          <TaskList
            planner={planner}
            tasks={tasks.filter((task) => task.time)}
            events={{ day, list: events }}
            now={now}
          />
          {tasks.some((task) => !task.time) && (
            <section aria-label={`Any time, ${shortDate(day)}`}>
              <h4>Any time</h4>
              <TaskList
                planner={planner}
                tasks={tasks.filter((task) => !task.time)}
                now={now}
              />
            </section>
          )}
        </section>
      ))}
      <Link className="add" to={PATHS.planner}>
        <Icon name="calendar-days" />
        {coming.length > 0
          ? 'Open the planner'
          : 'Plan something in the calendar'}
      </Link>
    </section>
  );
}

export function Deadlines(props: CardProps) {
  const { planner, today, now, card } = props;
  const { days = 7 } = card;
  const tasks = deadlinesUntil(planner, today, addDays(today, days));
  return (
    <section className="card" aria-label="Upcoming deadlines">
      <div className="card-top">
        <h2>Deadlines</h2>
        <span>{periodLabel(days, props)}</span>
      </div>
      {tasks.length === 0 && (
        <p className="muted">Nothing is overdue and nothing is due soon.</p>
      )}
      <TaskList planner={planner} tasks={tasks} now={now} />
    </section>
  );
}

export function Tomorrow({ planner, day: shown, today, now }: CardProps) {
  const name = shown === today ? 'Tomorrow' : 'The next day';
  const day = addDays(shown, 1);
  const tasks = tasksOn(planner, day).filter((task) => !task.done);
  const events = eventsOn(planner, day);
  const more = tasks.length - SHOWN;
  return (
    <section className="card" aria-label={name}>
      <div className="card-top">
        <h2>{name}</h2>
        <span>{shortDate(day)}</span>
      </div>
      {tasks.length + events.length === 0 && (
        <p className="muted">
          {day < today ? 'Nothing was left open.' : 'Nothing is planned yet.'}
        </p>
      )}
      <TaskList
        planner={planner}
        tasks={tasks.slice(0, SHOWN)}
        events={{ day, list: events }}
        now={now}
      />
      <Link className="add" to={pathTo.day(day, today)}>
        <Icon name="arrow-right" />
        {more > 0
          ? `${counted(more, 'more task')}, open the day`
          : 'Open the day'}
      </Link>
    </section>
  );
}

export function Inbox({ planner, now }: CardProps) {
  const tasks = sortInbox(planner, inboxTasks(planner), 'due');
  return (
    <section className="card" aria-label="Inbox">
      <div className="card-top">
        <h2>Inbox</h2>
        <span>{counted(tasks.length, 'task')}</span>
      </div>
      {tasks.length === 0 && <p className="muted">Nothing is waiting.</p>}
      <TaskList planner={planner} tasks={tasks.slice(0, SHOWN)} now={now} />
      <Link className="add" to={PATHS.inbox}>
        <Icon name="inbox" />
        Sort out the inbox
      </Link>
    </section>
  );
}
