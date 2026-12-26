import { Link } from 'react-router';
import type { Planner, Review } from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { longDate, toDay, weekLabel } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import OutcomeLists from './OutcomeLists.tsx';
import Results from './Results.tsx';

interface Props {
  planner: Planner;
  review: Review;
  today: string;
}

// What was seen and decided. Nothing here changes any more.
export default function Finished({ planner, review, today }: Props) {
  const { finished, helped, change } = review;
  if (!finished) return null;
  const { at, next, outcome } = finished;
  return (
    <>
      <Results review={review} planner={planner} />
      <section className="card" aria-label="Decisions">
        <div className="card-top">
          <h2>What was decided</h2>
          <span>{longDate(toDay(at))}</span>
        </div>
        <OutcomeLists outcome={outcome} next={next} />
        <Link className="add" to={pathTo.week(next, today)}>
          <Icon name="calendar-days" />
          Open the plan for {weekLabel(next)}
        </Link>
      </section>
      {(helped || change) && (
        <section className="card review-said" aria-label="Notes">
          <h2>Notes</h2>
          {helped && (
            <p>
              <b>What helped</b>
              {helped}
            </p>
          )}
          {change && (
            <p>
              <b>What to change</b>
              {change}
            </p>
          )}
        </section>
      )}
    </>
  );
}
