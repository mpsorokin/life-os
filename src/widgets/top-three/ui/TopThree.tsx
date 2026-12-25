import { useState } from 'react';
import {
  canFollow,
  changePlanner,
  changeWithUndo,
  followTask,
  isMovedOut,
  MAX_PRIORITIES,
  pinStep,
  pinTask,
  prioritiesOf,
  priorityTotal,
  raisePriority,
  unpinTask,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { TaskItem, whenLabel } from '@/features/edit-task/index.ts';
import { mondayOf, uid, weekLabel } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { PriorityPicker } from './PriorityPicker.tsx';
import './topThree.css';

interface Props {
  planner: Planner;
  day: string; // any day of the week
  today: string;
  now: Date;
}

// Up to three results of a week. They are tasks of the plan, so done here is done
// everywhere. A past week only shows what was chosen.
export function TopThree({ planner, day, today, now }: Props) {
  const [picking, setPicking] = useState(false);
  const monday = mondayOf(day);
  const thisWeek = mondayOf(today);
  const past = monday < thisWeek;
  const tasks = prioritiesOf(planner, monday);
  const { done, total } = priorityTotal(planner, monday);

  const unpin = (task: Task) =>
    changeWithUndo(
      (p) => unpinTask(p, monday, task.id),
      `${task.title}: no longer in the top three, the task stays`,
    );
  const moved = (task: Task) => (
    <>
      <span>Moved to: {whenLabel({ ...task, time: null })}</span>
      {canFollow(planner, task) && (
        <button
          type="button"
          aria-label={`Pin in its new week: ${task.title}`}
          onClick={() =>
            changeWithUndo(
              (p) => followTask(p, monday, task.id, today),
              `${task.title}: in the top three of its new week`,
            )
          }
        >
          Pin there
        </button>
      )}
      {!past && (
        <button
          type="button"
          aria-label={`Free the place of: ${task.title}`}
          onClick={() => unpin(task)}
        >
          Free the place
        </button>
      )}
    </>
  );

  return (
    <section className="card top-three" aria-label="Top three">
      <div className="card-top">
        <h2>Top three</h2>
        <span>
          {monday === thisWeek ? 'This week' : weekLabel(monday)}
          {total > 0 &&
            `: ${done} of ${total}, ${Math.round((done / total) * 100)}%`}
        </span>
      </div>
      {total === 0 && (
        <p className="muted">
          {past
            ? 'Nothing was chosen for this week.'
            : 'What would make this week a good one? Choose up to three results.'}
        </p>
      )}
      <ol>
        {tasks.map((task, i) => (
          <TaskItem
            key={task.id}
            planner={planner}
            task={task}
            now={now}
            action={
              !past && (
                <>
                  {i > 0 && (
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`More important: ${task.title}`}
                      onClick={() =>
                        changePlanner((p) => raisePriority(p, monday, task.id))
                      }
                    >
                      <Icon name="chevron-up" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove from the top three: ${task.title}`}
                    onClick={() => unpin(task)}
                  >
                    <Icon name="x" />
                  </button>
                </>
              )
            }
            below={isMovedOut(task, monday) && moved(task)}
          />
        ))}
      </ol>
      {!past && (
        <button type="button" className="add" onClick={() => setPicking(true)}>
          <Icon name={total < MAX_PRIORITIES ? 'plus' : 'repeat'} />
          {total < MAX_PRIORITIES ? 'Choose a result' : 'Replace a result'}
        </button>
      )}
      {picking && (
        <PriorityPicker
          planner={planner}
          monday={monday}
          onPick={(candidate, instead) => {
            const made = { id: uid(), created: today };
            changeWithUndo(
              (p) =>
                candidate.kind === 'task'
                  ? pinTask(p, monday, candidate.id, instead)
                  : pinStep(p, monday, candidate.link, made, instead),
              `${candidate.title}: in the top three`,
            );
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  );
}
