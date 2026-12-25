import { isEmptyWeek, type Review } from '@/entities/planner/index.ts';
import {
  addDays,
  clockOf,
  longDate,
  timeLabel,
  toDay,
  weekLabel,
} from '@/shared/lib/index.ts';
import { compareWeeks } from '../model/labels.ts';

// The numbers that were put aside at the start of the review
export default function Results({ review }: { review: Review }) {
  const { id, at, result, before } = review;
  const counted = toDay(at);
  const moved = review.tasks.filter((task) => task.moved).length;
  const mark = (partial: boolean | undefined) => partial && '*';
  return (
    <section className="card" aria-label="Results">
      <h2 tabIndex={-1}>What the week came to</h2>
      {isEmptyWeek(result) && (
        <p className="muted">Nothing was planned for this week.</p>
      )}
      <table className="review-table">
        <thead>
          <tr>
            <td />
            <th scope="col">
              {weekLabel(id)}
              {mark(result.partial)}
            </th>
            <th scope="col">
              {weekLabel(addDays(id, -7))}
              {mark(before.partial)}
            </th>
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {compareWeeks(result, before).map(({ name, now, then, change }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{now}</td>
              <td>{then}</td>
              <td>{change}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Counted on {longDate(counted)}, {timeLabel(clockOf(at))}. What is done
        or moved later does not change it.
        {counted < addDays(id, 6) &&
          ' The week was not over: its whole plan is here, habits only up to that day.'}
        {moved > 0 &&
          ` ${moved} of the tasks had been moved out of the week before the review.`}
      </p>
      {(result.partial || before.partial) && (
        <p className="muted">
          * The history of changes does not cover the whole week. Tasks that
          were moved out of it and some goal steps may be missing.
        </p>
      )}
    </section>
  );
}
