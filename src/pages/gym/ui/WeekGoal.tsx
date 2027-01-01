import { Link } from 'react-router';
import {
  changePlanner,
  workoutsInWeek,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { counted, weekdayShort, weekOf } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';

const GOALS = [1, 2, 3, 4, 5, 6, 7];

export default function WeekGoal(props: {
  planner: Planner;
  today: string;
  compact?: boolean;
}) {
  const { planner, today } = props;
  const trained = new Set(
    planner.workouts.filter((w) => w.done).map((w) => w.date),
  );
  return (
    <section className="card training-days">
      <div className="card-top">
        <h2>This week</h2>
        <label>
          Goal
          <select
            value={planner.workoutGoal}
            onChange={(event) => {
              const workoutGoal = Number(event.target.value);
              changePlanner((p) => ({ ...p, workoutGoal }));
            }}
          >
            {GOALS.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        <b
          className="gym-goal"
          style={shareStyle(
            Math.min(1, workoutsInWeek(planner, today) / planner.workoutGoal),
          )}
        >
          {workoutsInWeek(planner, today)}
        </b>{' '}
        of {counted(planner.workoutGoal, 'training day')}
      </p>
      <div className="gym-days">
        {weekOf(today).map((day) => (
          <span
            key={day}
            data-on={trained.has(day) || undefined}
            data-today={day === today || undefined}
          >
            {weekdayShort(day)}
          </span>
        ))}
      </div>
      {!props.compact && (
        <Link className="add" to={PATHS.weight}>
          <Icon name="scale" />
          Body weight
        </Link>
      )}
    </section>
  );
}
