import {
  changePlanner,
  changeReview,
  findTask,
  MAX_REVIEW_NOTE,
  prioritiesOf,
  taskOfStep,
  unplanNext,
  type Review,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { useSavedText, weekLabel } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import DaySelect from './DaySelect.tsx';
import GoalList from './GoalList.tsx';
import type { StepProps } from './props.ts';
import TopNext from './TopNext.tsx';

const NOTES = [
  ['helped', 'What helped?'],
  ['change', 'What to change?'],
] as const;

function Note(props: { review: Review; name: 'helped' | 'change' }) {
  const { review, name } = props;
  const { text, change, store } = useSavedText(review[name], (typed) =>
    changePlanner((p) => changeReview(p, review.id, () => ({ [name]: typed }))),
  );
  return (
    <textarea
      rows={2}
      maxLength={MAX_REVIEW_NOTE}
      value={text}
      onChange={(event) => change(event.target.value)}
      onBlur={store}
    />
  );
}

export default function NextWeek(props: StepProps) {
  const { after, review, next } = props;
  const top = prioritiesOf(after, next).map(({ id }) => id);
  const others = review.plans.flatMap((plan) => {
    const task = plan.link
      ? taskOfStep(after, plan.link)
      : findTask(after, plan.id);
    return task && !task.done && !top.includes(task.id) ? [{ plan, task }] : [];
  });
  return (
    <>
      <div className="review-columns">
        <TopNext {...props} />
        <GoalList {...props} />
      </div>
      <section className="card" aria-label="Also for the next week">
        <div className="card-top">
          <h2>Also for the next week</h2>
          <span>{weekLabel(next)}</span>
        </div>
        {others.length > 0 && (
          <ul className="review-list">
            {others.map(({ plan, task }) => (
              <li key={plan.id}>
                <b>{task.title}</b>
                <DaySelect {...props} task={task} />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Take back: ${task.title}`}
                  onClick={() =>
                    changePlanner((p) => unplanNext(p, review.id, plan.id))
                  }
                >
                  <Icon name="x" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          className="add"
          onClick={() => newTask(null, { week: next })}
        >
          <Icon name="plus" />
          Add a task to the plan now
        </button>
      </section>
      <section className="card form" aria-label="Notes">
        <h2>Two short notes, if you like</h2>
        <div className="review-notes">
          {NOTES.map(([name, question]) => (
            <label key={name}>
              {question}
              <Note review={review} name={name} />
            </label>
          ))}
        </div>
      </section>
    </>
  );
}
