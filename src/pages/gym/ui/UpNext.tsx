import type { ReactNode } from 'react';
import {
  changeWithUndo,
  draftsOf,
  missedTrainings,
  nextTraining,
  removeTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { askToMove, editTask, newTask } from '@/features/edit-task/index.ts';
import {
  StartTraining,
  trainingPlan,
  trainingWhen,
} from '@/features/start-training/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  today: string;
  onSkip: () => void; // before the row goes away, for the focus
  actions?: ReactNode;
  period?: ReactNode;
}

// The next workout in the plan and those that were missed. The plan itself is in
// Planner: everything here opens or moves its task.
export default function UpNext({
  planner,
  today,
  onSkip,
  actions,
  period,
}: Props) {
  const next = nextTraining(planner, today);
  const missed = missedTrainings(planner, today);
  const canStart =
    next !== null &&
    (next.day === today || next.day === null) &&
    draftsOf(planner).length === 0;
  const skip = (task: Task) => {
    onSkip();
    changeWithUndo((p) => removeTask(p, task.id), `“${task.title}” skipped`);
  };
  return (
    <section className="card gym-next" aria-label="Up next" tabIndex={-1}>
      <div className="gym-tools">
        {actions}
        <button
          type="button"
          className="add"
          onClick={() =>
            newTask(today, { title: 'Workout', dir: 'gym', training: {} })
          }
        >
          <Icon name="calendar-days" />
          Plan a workout
        </button>
        {period}
      </div>
      {next ? (
        <div className="gym-schedule">
          <h2>Up next</h2>
          <button
            type="button"
            className="gym-plan"
            onClick={() => editTask(next.task)}
          >
            <b>{next.task.title}</b>
            <span>
              {trainingWhen(next.task, today)}.{' '}
              {trainingPlan(planner, next.task)}
            </span>
          </button>
          {canStart && (
            <div className="form-actions">
              <StartTraining planner={planner} task={next.task} />
            </div>
          )}
        </div>
      ) : (
        <p className="gym-no-plan">
          No workout is planned for the next four weeks.
        </p>
      )}
      {missed.length > 0 && (
        <section aria-label="Missed">
          <h3>Missed</h3>
          <ul>
            {missed.map((task) => {
              const name = `${task.title}, ${trainingWhen(task, today)}`;
              return (
                <li key={task.id}>
                  <button
                    type="button"
                    className="gym-plan"
                    onClick={() => editTask(task)}
                  >
                    <b>{task.title}</b>
                    <span>
                      {task.date ? trainingWhen(task, today) : 'Last week'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn soft"
                    aria-label={`Move: ${name}`}
                    onClick={() => askToMove({ id: task.id })}
                  >
                    Move
                  </button>
                  <button
                    type="button"
                    className="btn soft"
                    aria-label={`Skip: ${name}`}
                    onClick={() => skip(task)}
                  >
                    Skip
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </section>
  );
}
