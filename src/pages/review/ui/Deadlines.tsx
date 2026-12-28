import {
  changePlanner,
  findTask,
  planNext,
  TaskMarks,
  unplanNext,
  weekOfTask,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask, whenLabel } from '@/features/edit-task/index.ts';
import { counted } from '@/shared/lib/index.ts';
import type { StepProps } from './props.ts';

// Open tasks that are not in the plan of the week, but are due soon or overdue
export default function Deadlines(props: StepProps & { tasks: Task[] }) {
  const { planner, after, review, next, now, tasks } = props;
  if (tasks.length === 0) return null;
  return (
    <section className="card" aria-label="Deadlines">
      <div className="card-top">
        <h2>Deadlines to keep in mind</h2>
        <span>{counted(tasks.length, 'task')}</span>
      </div>
      <ul className="review-list">
        {tasks.map((task) => {
          const isPlanned = review.plans.some(({ id }) => id === task.id);
          const then = findTask(after, task.id) ?? task;
          return (
            <li key={task.id}>
              <button
                type="button"
                className="task-title"
                onClick={() => editTask(task)}
              >
                <b className="row-title">{task.title}</b>
                <span className="row-note">
                  {whenLabel(then)}
                  <TaskMarks planner={planner} task={task} now={now} />
                </span>
              </button>
              {isPlanned ? (
                <button
                  type="button"
                  className="pill"
                  aria-label={`Take back: ${task.title}`}
                  onClick={() =>
                    changePlanner((p) => unplanNext(p, review.id, task.id))
                  }
                >
                  Take back
                </button>
              ) : (
                weekOfTask(then) !== next && (
                  <button
                    type="button"
                    className="pill"
                    aria-label={`Plan for next week: ${task.title}`}
                    onClick={() =>
                      changePlanner((p) =>
                        planNext(p, review.id, { id: task.id }),
                      )
                    }
                  >
                    Plan for next week
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
