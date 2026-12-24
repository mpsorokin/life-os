import {
  changePlanner,
  habitShare,
  habitsOn,
  isHabitDone,
  markOf,
  setMark,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { newHabit } from '@/features/edit-habit/index.ts';
import { CheckButton, color, Icon } from '@/shared/ui/index.ts';
import './habitList.css';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

export default function HabitList({ planner, day, today }: Props) {
  const onMark = (habit: Habit, value: number) =>
    changePlanner((p) => setMark(p, habit, day, value));
  const habits = habitsOn(planner, day);
  const done = habits.filter((h) => isHabitDone(planner, h, day)).length;
  return (
    <section className="card">
      <div className="card-top">
        <h2>Привычки</h2>
        <span>
          {done} из {habits.length}
        </span>
      </div>
      {habits.length === 0 && (
        <p className="muted">На этот день привычек нет.</p>
      )}
      <ul className="habits">
        {habits.map((habit) => {
          const value = markOf(planner, habit, day);
          const isDone = value >= habit.target;
          return (
            <li
              key={habit.id}
              className="tinted"
              style={color(habit.color, habitShare(planner, habit, day))}
              data-done={isDone || undefined}
            >
              <div>
                <b>{habit.name}</b>
                {habit.target > 1 && (
                  <span>
                    {value} из {habit.target} {habit.unit}
                  </span>
                )}
              </div>
              {habit.target > 1 ? (
                <>
                  <button
                    type="button"
                    className="step"
                    aria-label={`${habit.name}: меньше`}
                    disabled={value === 0}
                    onClick={() => onMark(habit, value - 1)}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="step"
                    aria-label={`${habit.name}: больше`}
                    onClick={() => onMark(habit, value + 1)}
                  >
                    +
                  </button>
                </>
              ) : (
                <CheckButton
                  checked={isDone}
                  label={habit.name}
                  onToggle={() => onMark(habit, isDone ? 0 : 1)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="add"
        onClick={() => newHabit(today, planner.habits.length)}
      >
        <Icon name="plus" />
        Добавить привычку
      </button>
    </section>
  );
}
