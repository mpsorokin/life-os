import {
  applyReview,
  changePlanner,
  changeReview,
  changeWithUndo,
  dropReview,
  nextWeek,
  reviewNow,
  type Planner,
  type Review,
  type ReviewStep,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { STEPS } from '../model/labels.ts';
import Confirm from './Confirm.tsx';
import NextWeek from './NextWeek.tsx';
import Results from './Results.tsx';
import SortOut from './SortOut.tsx';

interface Props {
  planner: Planner;
  review: Review;
  today: string;
  now: Date;
  onStep: () => void;
  onDrop: () => void;
}

// Four steps in any order. Each choice is stored at once, in the draft only.
export default function Draft(props: Props) {
  const { planner, review, today, now, onStep, onDrop } = props;
  const context = {
    planner,
    after: applyReview(planner, review, today),
    review,
    next: nextWeek(review.id, today),
    today,
    now,
  };
  const at = STEPS.findIndex(([id]) => id === review.step);
  const previous = STEPS[at - 1];
  const following = STEPS[at + 1];
  const go = (step: ReviewStep) => {
    onStep();
    changePlanner((p) => changeReview(p, review.id, () => ({ step })));
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      <nav className="segment review-steps" aria-label="Steps of the review">
        {STEPS.map(([id, name]) => (
          <button
            type="button"
            key={id}
            aria-current={id === review.step ? 'step' : undefined}
            onClick={() => go(id)}
          >
            {name}
          </button>
        ))}
      </nav>
      {review.step === 'results' && (
        <Results review={reviewNow(planner, review)} planner={planner} />
      )}
      {review.step === 'sort' && <SortOut {...context} />}
      {review.step === 'next' && <NextWeek {...context} />}
      {review.step === 'finish' && (
        <Confirm {...context} onSort={() => go('sort')} onFinish={onStep} />
      )}
      <div className="form-actions">
        {following && (
          <button
            type="button"
            className="btn"
            onClick={() => go(following[0])}
          >
            Go on: {following[1].toLowerCase()}
          </button>
        )}
        {previous && (
          <button
            type="button"
            className="btn soft"
            onClick={() => go(previous[0])}
          >
            Back
          </button>
        )}
      </div>
      <button
        type="button"
        className="add"
        onClick={() => {
          onDrop();
          changeWithUndo(
            (p) => dropReview(p, review.id),
            'The draft of the review is deleted. The tasks stay as they are now',
          );
        }}
      >
        <Icon name="x" />
        Delete this draft
      </button>
    </>
  );
}
