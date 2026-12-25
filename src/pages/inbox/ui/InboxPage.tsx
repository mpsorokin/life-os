import { inboxTasks, usePlanner } from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';

export default function InboxPage() {
  const now = useNow();
  const planner = usePlanner(toDay(now));
  const tasks = inboxTasks(planner).sort(
    (a, b) => Number(a.done) - Number(b.done),
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Inbox</h1>
          <p className="muted">
            Tasks without a day or a week. Tap one to give it a date.
          </p>
        </div>
        <div className="head-actions">
          <PlannerTabs planner={planner} />
        </div>
      </div>
      <section className="card" aria-label="Inbox">
        {tasks.length === 0 && <p className="muted">Nothing is waiting.</p>}
        <ul>
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              planner={planner}
              task={task}
              now={now}
              action={<TimerButton planner={planner} task={task} />}
            />
          ))}
        </ul>
        <button type="button" className="add" onClick={() => newTask(null)}>
          <Icon name="plus" />
          Add a task
        </button>
      </section>
    </>
  );
}
