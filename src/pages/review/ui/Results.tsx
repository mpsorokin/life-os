import { Link } from 'react-router';
import {
  habitResults,
  isEmptyWeek,
  type HabitResult,
  type Planner,
  type Review,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  clockOf,
  counted,
  isSame,
  longDate,
  planDay,
  timeLabel,
  toDay,
  weekLabel,
} from '@/shared/lib/index.ts';
import { compareWeeks } from '../model/labels.ts';

// “Water: 5 of 7 days”
function Habits(props: { title: string; list: HabitResult[]; day: string }) {
  if (props.list.length === 0) return null;
  return (
    <div>
      <h3>{props.title}</h3>
      <ul>
        {props.list.map(({ id, name, done, total }) => (
          <li key={id}>
            <Link to={pathTo.habit(id, props.day)}>{name}</Link>
            <span>
              {done} of {counted(total, 'day')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The numbers that were put aside at the start of the review. Habits follow what is
// corrected until it is finished, see reviewNow().
export default function Results(props: { review: Review; planner: Planner }) {
  const { review, planner } = props;
  const { id, at, result, before } = review;
  const each = result.each ?? [];
  const current = habitResults(planner, id, planDay(at));
  const [saved, now] = [result, current].map(({ habits, weekly }) => ({
    habits,
    weekly: weekly ?? { done: 0, total: 0 },
  }));
  const isCorrected = review.finished && !isSame(saved, now);
  const countedOn = toDay(at);
  const moved = review.tasks.filter((task) => task.moved).length;
  const mark = (partial: boolean | undefined) => partial && '*';
  return (
    <section className="card" aria-label="Results">
      <h2 tabIndex={-1}>What the week came to</h2>
      {isEmptyWeek(result) && (
        <p className="muted">Nothing was planned for this week.</p>
      )}
      <table className="number-table review-table">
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
        Counted on {longDate(countedOn)}, {timeLabel(clockOf(at))}. What is done
        or moved later does not change it
        {review.finished
          ? '.'
          : ', only habits follow what is corrected until the review is finished.'}
        {countedOn < addDays(id, 6) &&
          ' The week was not over: its whole plan is here, habits only up to that day.'}
        {moved > 0 &&
          ` ${moved} of the tasks had been moved out of the week before the review.`}
      </p>
      {isCorrected && (
        <p className="muted">
          These are the numbers saved with the review. By the entries of now the
          habits of that week come to{' '}
          {compareWeeks({ ...result, ...current }, before)
            .filter(({ name }) => name.startsWith('Habits'))
            .map(({ name, now: value }) =>
              name === 'Habits' ? value : `${value} of any days`,
            )
            .join(', ')}
          .
        </p>
      )}
      {each.length > 0 && (
        <div className="review-habits">
          <Habits
            title="Habits of set days"
            list={each.filter(({ weekly }) => !weekly)}
            day={id}
          />
          <Habits
            title="Habits of any days"
            list={each.filter(({ weekly }) => weekly)}
            day={id}
          />
        </div>
      )}
      {(result.partial || before.partial) && (
        <p className="muted">
          * The history of changes does not cover the whole week. Tasks that
          were moved out of it and some goal steps may be missing.
        </p>
      )}
    </section>
  );
}
