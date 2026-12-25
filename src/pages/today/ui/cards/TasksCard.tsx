import { newTask } from '@/features/edit-task/index.ts';
import { mondayOf, useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { dayLists } from '../../model/cards.ts';
import { weekFolded } from '../../model/weekFolded.ts';
import type { CardProps } from './props.ts';
import TaskList from './TaskList.tsx';

export default function TasksCard({ planner, day, today, now }: CardProps) {
  const folded = useStoredValue(weekFolded);
  const { tasks, deadlines, ofWeek } = dayLists(planner, day, today);
  const waiting = ofWeek.filter((task) => !task.done).length;
  return (
    <section className="card">
      <div className="card-top">
        <h2>Tasks</h2>
        <span>
          {tasks.filter((t) => t.done).length} of {tasks.length}
        </span>
      </div>
      <TaskList planner={planner} tasks={tasks} now={now} />
      <button type="button" className="add" onClick={() => newTask(day)}>
        <Icon name="plus" />
        Add a task
      </button>
      {deadlines.length > 0 && (
        <section className="today-group" aria-label="Deadlines">
          <h3>
            <Icon name="flag" />
            Deadlines
          </h3>
          <TaskList planner={planner} tasks={deadlines} now={now} />
        </section>
      )}
      <section className="today-group" aria-label="For the week">
        <h3>
          <button
            type="button"
            aria-expanded={!folded}
            onClick={() => weekFolded.set(!folded)}
          >
            <Icon name="calendar-days" />
            For the week
            {waiting > 0 && <span>{waiting}</span>}
            <Icon name={folded ? 'chevron-down' : 'chevron-up'} />
          </button>
        </h3>
        {!folded && (
          <>
            <TaskList planner={planner} tasks={ofWeek} now={now} />
            <button
              type="button"
              className="add"
              onClick={() => newTask(null, { week: mondayOf(day) })}
            >
              <Icon name="plus" />
              Add for the week
            </button>
          </>
        )}
      </section>
    </section>
  );
}
