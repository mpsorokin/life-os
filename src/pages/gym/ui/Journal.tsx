import { useRef } from 'react';
import { Link } from 'react-router';
import {
  journalOf,
  pastExercises,
  pastWorkouts,
  workoutTitle,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  counted,
  dayAndMonthShort,
  fullDateShort,
  shortDate,
  useFocusNext,
} from '@/shared/lib/index.ts';
import {
  OF_CHART,
  PERIODS,
  readJournal,
  ROWS,
  sizeLabel,
} from '../model/journal.ts';

export const JOURNAL = 'journal'; // the place on the page, for links

interface Props {
  planner: Planner;
  today: string;
  openId: string | undefined;
  params: URLSearchParams;
  linkTo: (id: string) => string;
  onChange: (patch: Record<string, string>) => void; // '' takes it away
}

// Finished workouts, newest first. The filters go before the number of rows.
export default function Journal(props: Props) {
  const { planner, today, openId, params, linkTo, onChange } = props;
  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const exercises = pastExercises(planner);
  const query = readJournal(params, exercises, today);
  const total = pastWorkouts(planner).length;
  const found = journalOf(planner, query);
  const shown = found.slice(0, query.rows);
  const filter = (patch: Record<string, string>) =>
    onChange({ ...patch, rows: '' });

  return (
    <section
      ref={root}
      id={JOURNAL}
      tabIndex={-1}
      className="card"
      aria-label="Past workouts"
    >
      <div className="card-top">
        <h2>Past workouts</h2>
        {total > 0 && (
          <span aria-live="polite">
            {query.isFiltered ? `${found.length} of ${total}` : total}
          </span>
        )}
      </div>
      {total === 0 && (
        <p className="muted">
          Finished workouts will appear here. Those of the old gym tracker are
          imported in My account, Data and backup.
        </p>
      )}
      {total > 0 && (
        <div className="gym-filters form">
          <input
            type="search"
            aria-label="Name contains"
            placeholder="Find by name"
            value={query.name}
            onChange={(event) => filter({ name: event.target.value })}
          />
          <select
            aria-label="Exercise"
            value={query.exercise}
            onChange={(event) => filter({ exercise: event.target.value })}
          >
            <option value="">All exercises</option>
            {exercises.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Period"
            value={query.days}
            onChange={(event) => filter({ days: event.target.value })}
          >
            <option value="">All time</option>
            {PERIODS.map(([days, name]) => (
              <option key={days} value={days}>
                {name}
              </option>
            ))}
            {query.days === OF_CHART && query.from && query.to && (
              <option value={OF_CHART}>
                {dayAndMonthShort(query.from)} – {fullDateShort(query.to)}, as
                in the chart
              </option>
            )}
          </select>
        </div>
      )}
      {total > 0 && found.length === 0 && (
        <p className="muted">No workouts match these filters.</p>
      )}
      <ul className="gym-log">
        {shown.map((workout) => (
          <li key={workout.id}>
            <Link
              to={linkTo(workout.id)}
              aria-current={workout.id === openId || undefined}
            >
              <b>{workoutTitle(workout)}</b>
              <span>
                {workout.date.slice(0, 4) === today.slice(0, 4)
                  ? shortDate(workout.date)
                  : fullDateShort(workout.date)}
                . {sizeLabel(workout)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {found.length > shown.length && (
        <button
          type="button"
          className="add"
          onClick={() => {
            focusNext(`.gym-log li:nth-child(${shown.length + 1}) a`);
            onChange({ rows: String(shown.length + ROWS) });
          }}
        >
          Show more: {counted(found.length - shown.length, 'workout')} left
        </button>
      )}
      {query.isFiltered && (
        <button
          type="button"
          className="add"
          onClick={() => {
            focusNext('input');
            filter({ name: '', exercise: '', days: '' });
          }}
        >
          Clear the filters
        </button>
      )}
    </section>
  );
}
