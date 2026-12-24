import {
  habitsOn,
  isHabitDone,
  shareOf,
  tasksOn,
  workoutsInWeek,
  type Planner,
} from '@/entities/planner/index.ts';
import { shareStyle } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

export default function DaySummary({ planner, day, today }: Props) {
  const share = shareOf(planner, day) ?? 0;
  const tasks = tasksOn(planner, day);
  const habits = habitsOn(planner, day);
  return (
    <section className="card summary">
      <h2>Итог дня</h2>
      <div className="summary-ring" style={shareStyle(share)}>
        <b>{Math.round(share * 100)}%</b>
        <span>сделано</span>
      </div>
      <ul>
        <li>
          <b>
            {tasks.filter((t) => t.done).length}/{tasks.length}
          </b>
          дела
        </li>
        <li>
          <b>
            {habits.filter((h) => isHabitDone(planner, h, day)).length}/
            {habits.length}
          </b>
          привычки
        </li>
        <li>
          <b>
            {workoutsInWeek(planner, today)}/{planner.workoutGoal}
          </b>
          зал
        </li>
      </ul>
    </section>
  );
}
