import {
  changePlanner,
  workoutsInWeek,
  type Planner,
} from '@/entities/planner/index.ts';
import { weekdayShort, weekOf } from '@/shared/lib/index.ts';

const GOALS = [1, 2, 3, 4, 5, 6, 7];

export default function WeekGoal(props: { planner: Planner; today: string }) {
  const { planner, today } = props;
  const trained = new Set(
    planner.workouts.filter((w) => w.done).map((w) => w.date),
  );
  return (
    <section className="card gym-goal">
      <div className="card-top">
        <h2>Эта неделя</h2>
        <label>
          Цель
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
        <b>{workoutsInWeek(planner, today)}</b> из {planner.workoutGoal}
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
    </section>
  );
}
