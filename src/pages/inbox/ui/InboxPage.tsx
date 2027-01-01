import { useRef, useState } from 'react';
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
import { moveTask, newTask } from '@/features/edit-task/index.ts';
import {
  counted,
  planDay,
  useMedia,
  useFocusNext,
  useNow,
} from '@/shared/lib/index.ts';
import { Check, Icon } from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import InboxTimes from './InboxTimes.tsx';
import InboxList from './InboxList.tsx';
import InboxTools from './InboxTools.tsx';
import MoveDialog from './MoveDialog.tsx';
import './inbox.css';

export default function InboxPage() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const [order, setOrder] = useState<InboxOrder>('due');
  const [filters, setFilters] = useState<InboxFilter[]>([]);
  // null: not choosing
  const [chosen, setChosen] = useState<string[] | null>(null);
  const [moving, setMoving] = useState(false);

  const inbox = inboxTasks(planner);
  const tasks = sortInbox(planner, inbox, order, filters);
  const wide = useMedia('(min-width:1001px)');
  const [selected, select] = useState<string | null>(null);
  const active =
    wide && !chosen
      ? (tasks.find((t) => t.id === selected) ?? tasks[0])
      : undefined;
  const someday = sortInbox(planner, somedayTasks(planner), order, filters);
  // One that was chosen may be done or moved elsewhere meanwhile.
  const picked = tasks.filter(({ id }) => chosen?.includes(id));

  // A sorted task leaves the list: the focus goes to its neighbour.
  const page = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(page);
  const leave = (next: Task | undefined) =>
    focusNext(...(next ? [`[data-sort='${next.id}']`] : []), 'h1');
  const move = (task: Task, place: Place, next: Task | undefined) => {
    leave(next);
    moveTask(task, place);
  };
  const listOf = (list: Task[]) => (
    <InboxList
      planner={planner}
      tasks={list}
      preview={list === tasks && active ? { id: active.id, select } : undefined}
      now={now}
      today={today}
      onMove={move}
      onLeave={leave}
    />
  );

  return (
    <div ref={page}>
      <PlannerHead
        planner={planner}
        title="Inbox"
        focusable
        about="Plan or postpone tasks without a date."
      />
      <InboxTools
        order={order}
        filters={filters}
        onOrder={setOrder}
        onFilters={(next) => {
          setFilters(next);
          // What a filter hides is chosen no more, so it cannot come back into a move.
          const left = sortInbox(planner, inbox, order, next);
          if (chosen)
            setChosen(chosen.filter((id) => left.some((t) => t.id === id)));
        }}
      />
      <div className={active ? 'inbox-split' : undefined}>
        <section className="card" aria-label="Inbox">
          <div className="card-top">
            <h2>To sort out</h2>
            <span>
              {filters.length > 0
                ? `${tasks.length} of ${counted(inbox.length, 'task')}`
                : counted(inbox.length, 'task')}
            </span>
            {!chosen && tasks.length > 1 && (
              <button
                type="button"
                className="add inbox-choose"
                onClick={() => setChosen([])}
              >
                <Icon name="check" />
                Choose several
              </button>
            )}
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
                  <Check
                    className="inbox-pick"
                    checked={chosen.includes(task.id)}
                    onChange={(on) =>
                      setChosen(
                        on
                          ? [...chosen, task.id]
                          : chosen.filter((id) => id !== task.id),
                      )
                    }
                  >
                    {task.title}
                  </Check>
                </li>
              ))}
            </ul>
          ) : (
            listOf(tasks)
          )}
          {chosen ? (
            <div className="float-bar">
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
              <button
                type="button"
                className="add"
                onClick={() => newTask(null)}
              >
                <Icon name="plus" />
                Add a task
              </button>
            </div>
          )}
        </section>
        {active && (
          <InboxTimes
            planner={planner}
            task={active}
            now={now}
            onMove={(place) => {
              const index = tasks.indexOf(active);
              move(active, place, tasks[index + 1] ?? tasks[index - 1]);
            }}
          />
        )}
      </div>
      <section className="card inbox-someday" aria-label="Someday">
        <div className="card-top">
          <h2>Someday</h2>
          <span>{counted(someday.length, 'task')}</span>
        </div>
        <p className="muted">
          Put off on purpose and not counted in the inbox. Deadlines still
          remind of themselves.
        </p>
        {listOf(someday)}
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
            focusNext('h1');
          }}
        />
      )}
    </div>
  );
}
