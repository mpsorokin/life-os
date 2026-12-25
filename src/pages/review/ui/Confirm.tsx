import {
  changeWithUndo,
  currentPlanner,
  finishReview,
  reviewOutcome,
  reviewRows,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import Effects from './Effects.tsx';
import OutcomeLists from './OutcomeLists.tsx';
import type { StepProps } from './props.ts';

interface Props extends StepProps {
  onSort: () => void;
  onFinish: () => void;
}

// Everything that will happen, by name, and the only button that does it
export default function Confirm(props: Props) {
  const { planner, review, next, today, onSort, onFinish } = props;
  const again = reviewRows(planner, review, today).filter(
    ({ problem }) => problem,
  );
  const finish = () => {
    const change = (p: Planner) => finishReview(p, review.id, Date.now());
    const before = currentPlanner();
    if (change(before) === before) return; // something has changed just now
    onFinish();
    changeWithUndo(change, 'The review is finished');
    window.scrollTo({ top: 0 });
  };
  return (
    <>
      <Effects {...props} />
      <section className="card" aria-label="Check and finish">
        <h2>Check and finish</h2>
        {again.length > 0 && (
          <div className="review-again" role="alert">
            <p>
              {counted(again.length, 'task')} changed after you chose, or the
              day has passed. Choose again:{' '}
              {again.map(({ was }) => was.title).join(', ')}.
            </p>
            <button type="button" className="btn soft" onClick={onSort}>
              Back to sorting out
            </button>
          </div>
        )}
        <OutcomeLists
          outcome={reviewOutcome(planner, review, today)}
          next={next}
        />
        <button
          type="button"
          className="btn"
          disabled={again.length > 0}
          onClick={finish}
        >
          Finish the review
        </button>
      </section>
    </>
  );
}
