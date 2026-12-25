import { useState } from 'react';
import {
  changePlanner,
  changeReview,
  MAX_PRIORITIES,
  planNext,
  prioritiesOf,
  unplanNext,
  weekOfTask,
  type Candidate,
} from '@/entities/planner/index.ts';
import { uid, weekLabel } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { PriorityPicker } from '@/widgets/top-three/index.ts';
import DaySelect from './DaySelect.tsx';
import type { StepProps } from './props.ts';

// The top three of the next week, as it will be. The draft keeps the whole list,
// so results pinned earlier can be replaced as well.
export default function TopNext(props: StepProps) {
  const { after, review, next } = props;
  const [picking, setPicking] = useState(false);
  const tasks = prioritiesOf(after, next);
  const ids = tasks.map(({ id }) => id);

  const setTop = (top: string[]) =>
    changePlanner((p) => changeReview(p, review.id, () => ({ top })));
  const pick = (candidate: Candidate, instead?: string) => {
    const id = candidate.kind === 'task' ? candidate.id : uid();
    const top = instead
      ? ids.map((other) => (other === instead ? id : other))
      : [...ids, id];
    const isThere =
      candidate.kind === 'task' && weekOfTask(candidate.task) === next;
    changePlanner((p) =>
      changeReview(
        isThere
          ? p
          : planNext(p, review.id, {
              id,
              ...(candidate.kind === 'step' && { link: candidate.link }),
            }),
        review.id,
        () => ({ top }),
      ),
    );
  };

  return (
    <section
      className="card top-three review-three"
      aria-label="Top three of the next week"
    >
      <div className="card-top">
        <h2 tabIndex={-1}>Top three</h2>
        <span>{weekLabel(next)}</span>
      </div>
      {tasks.length === 0 && (
        <p className="muted">
          What would make the next week a good one? Choose up to three results.
        </p>
      )}
      <ol>
        {tasks.map((task, i) => (
          <li key={task.id} className="task">
            <b>{task.title}</b>
            <DaySelect {...props} task={task} />
            {i > 0 && (
              <button
                type="button"
                className="icon-button"
                aria-label={`More important: ${task.title}`}
                onClick={() =>
                  setTop([
                    ...ids.slice(0, i - 1),
                    task.id,
                    ...ids.filter((id, at) => at >= i - 1 && id !== task.id),
                  ])
                }
              >
                <Icon name="chevron-up" />
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove from the top three: ${task.title}`}
              onClick={() =>
                changePlanner((p) =>
                  unplanNext(
                    changeReview(p, review.id, () => ({
                      top: ids.filter((id) => id !== task.id),
                    })),
                    review.id,
                    task.id,
                  ),
                )
              }
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className="add" onClick={() => setPicking(true)}>
        <Icon name={tasks.length < MAX_PRIORITIES ? 'plus' : 'repeat'} />
        {tasks.length < MAX_PRIORITIES ? 'Choose a result' : 'Replace a result'}
      </button>
      {picking && (
        <PriorityPicker
          planner={after}
          monday={next}
          week="next week"
          onPick={pick}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  );
}
