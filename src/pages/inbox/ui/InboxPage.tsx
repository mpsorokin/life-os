import { useEffect, useRef, useState } from 'react';
import {
  inboxTasks,
  somedayTasks,
  sortInbox,
  usePlanner,
  type InboxFilter,
  type InboxOrder,
  type Place,
  type Task,
} from '@/entities/planner/index.ts';
import {
  moveTask,
  newTask,
  scheduleTask,
  TaskItem,
} from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import {
  counted,
  dayAndMonth,
  mondayOf,
  toDay,
  useNow,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';
import MoveDialog from './MoveDialog.tsx';
import './inbox.css';

const ORDERS: [InboxOrder, string][] = [
  ['due', 'The nearest deadline'],
  ['age', 'The oldest first'],
  ['project', 'Project'],
];
const FILTERS: [InboxFilter, string][] = [
  ['noProject', 'No project'],
  ['due', 'With a deadline'],
  ['noLength', 'Not estimated'],
];

export default function InboxPage() {
  const now = useNow();
  const today = toDay(now);
  const planner = usePlanner(today);
  const [order, setOrder] = useState<InboxOrder>('due');
  const [filters, setFilters] = useState<InboxFilter[]>([]);
  // null: not choosing
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [moving, setMoving] = useState(false);

  const inbox = inboxTasks(planner);
  const tasks = sortInbox(planner, inbox, order, filters);
  const someday = sortInbox(planner, somedayTasks(planner), order, filters);
  // Only what is on the screen moves: a filter may have hidden a chosen task.
  const picked = tasks.filter(({ id }) => chosen?.includes(id));

  // A sorted task leaves the list: the focus goes to its neighbour.
  const page = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    const target =
      page.current?.querySelector<HTMLElement>(focusNext.current) ??
      page.current?.querySelector<HTMLElement>('h1');
    focusNext.current = null;
    target?.focus();
  });
  const move = (list: Task[], task: Task, place: Place) => {
    const at = list.indexOf(task);
    const next = list[at + 1] ?? list[at - 1];
    focusNext.current = next ? `[data-sort='${next.id}']` : 'h1';
    moveTask(task, place);
  };

  const row = (list: Task[], task: Task) => (
    <TaskItem
      key={task.id}
      planner={planner}
      task={task}
      now={now}
      action={<TimerButton planner={planner} task={task} />}
      below={
        <>
          <button
            type="button"
            data-sort={task.id}
            aria-label={`Today: ${task.title}`}
            onClick={() => move(list, task, { date: today, time: null })}
          >
            Today
          </button>
          <button
            type="button"
            aria-label={`This week: ${task.title}`}
            onClick={() =>
              move(list, task, {
                date: null,
                week: mondayOf(today),
                time: null,
              })
            }
          >
            This week
          </button>
          <button
            type="button"
            aria-label={`Schedule: ${task.title}`}
            onClick={() => scheduleTask(task, today)}
          >
            Schedule
          </button>
          <button
            type="button"
            aria-label={`${task.someday ? 'Back to the inbox' : 'Someday'}: ${task.title}`}
            onClick={() =>
              move(list, task, {
                date: null,
                time: null,
                someday: !task.someday,
              })
            }
          >
            {task.someday ? 'To the inbox' : 'Someday'}
          </button>
          <span className="inbox-age">
            {task.created
              ? `Added ${dayAndMonth(task.created)}`
              : 'Date unknown'}
          </span>
        </>
      }
    />
  );

  return (
    <div ref={page}>
      <div className="page-head">
        <div>
          <h1 tabIndex={-1}>Inbox</h1>
          <p className="muted">
            Tasks without a day or a week. Decide when to do each one, or put it
            off.
          </p>
        </div>
        <div className="head-actions">
          <PlannerTabs planner={planner} />
        </div>
      </div>
      <div className="inbox-tools">
        <label>
          Sort by
          <select
            value={order}
            onChange={({ target: { value } }) =>
              setOrder(ORDERS.find(([id]) => id === value)?.[0] ?? 'due')
            }
          >
            {ORDERS.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div className="chips" role="group" aria-label="Show only">
          {FILTERS.map(([id, name]) => {
            const on = filters.includes(id);
            return (
              <button
                type="button"
                key={id}
                aria-pressed={on}
                onClick={() =>
                  setFilters(
                    on ? filters.filter((f) => f !== id) : [...filters, id],
                  )
                }
              >
                {on && <Icon name="check" />}
                {name}
              </button>
            );
          })}
        </div>
      </div>
      <section className="card" aria-label="Inbox">
        <div className="card-top">
          <h2>To sort out</h2>
          <span>
            {filters.length > 0
              ? `${tasks.length} of ${counted(inbox.length, 'task')}`
              : counted(inbox.length, 'task')}
          </span>
        </div>
        {tasks.length === 0 && (
          <p className="muted">
            {inbox.length > 0
              ? 'No task passes these filters.'
              : 'Nothing is waiting.'}
          </p>
        )}
        {chosen ? (
          <ul>
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="form-check inbox-pick">
                  <input
                    type="checkbox"
                    checked={chosen.includes(task.id)}
                    onChange={(event) =>
                      setChosen(
                        event.target.checked
                          ? [...chosen, task.id]
                          : chosen.filter((id) => id !== task.id),
                      )
                    }
                  />
                  {task.title}
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="inbox-list">
            {tasks.map((task) => row(tasks, task))}
          </ul>
        )}
        {chosen ? (
          <div className="form-actions inbox-bar">
            <button
              type="button"
              className="btn"
              disabled={picked.length === 0}
              onClick={() => setMoving(true)}
            >
              {picked.length > 0
                ? `Move ${counted(picked.length, 'task')}`
                : 'Move'}
            </button>
            <button
              type="button"
              className="btn soft"
              disabled={picked.length === tasks.length}
              onClick={() => setChosen(tasks.map(({ id }) => id))}
            >
              Choose all
            </button>
            <button
              type="button"
              className="btn soft"
              onClick={() => setChosen(null)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="inbox-more">
            <button type="button" className="add" onClick={() => newTask(null)}>
              <Icon name="plus" />
              Add a task
            </button>
            {tasks.length > 1 && (
              <button
                type="button"
                className="add"
                onClick={() => setChosen([])}
              >
                <Icon name="check" />
                Choose several
              </button>
            )}
          </div>
        )}
      </section>
      <section className="card inbox-someday" aria-label="Someday">
        <div className="card-top">
          <h2>Someday</h2>
          <span>{counted(someday.length, 'task')}</span>
        </div>
        <p className="muted">
          Put off on purpose and not counted in the inbox. Deadlines still
          remind of themselves.
        </p>
        <ul className="inbox-list">
          {someday.map((task) => row(someday, task))}
        </ul>
      </section>
      {moving && (
        <MoveDialog
          planner={planner}
          ids={picked.map(({ id }) => id)}
          today={today}
          onClose={() => setMoving(false)}
          onMoved={() => {
            setMoving(false);
            setChosen(null);
            focusNext.current = 'h1';
          }}
        />
      )}
    </div>
  );
}
