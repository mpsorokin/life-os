import {
  changePlanner,
  habitShare,
  isHabitDone,
  markOf,
  setMark,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { dayAndMonth, weekdayOf, weekdayShort } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  days: string[];
  today: string;
}

// Сетка, а не <table>: на телефоне название привычки встаёт над её днями.
export default function HabitWeek({ planner, days, today }: Props) {
  const cell = (habit: Habit, day: string) => {
    const value = markOf(planner, habit, day);
    const done = isHabitDone(planner, habit, day);
    const state =
      habit.target > 1
        ? `${value} из ${habit.target}`
        : done
          ? 'сделано'
          : 'нет';
    return (
      <div role="cell" key={day}>
        <button
          type="button"
          className="habit-cell"
          disabled={day > today}
          data-off={!habit.days.includes(weekdayOf(day)) || undefined}
          aria-pressed={done}
          aria-label={`${habit.name}, ${dayAndMonth(day)}: ${state}`}
          style={color(habit.color, habitShare(planner, habit, day))}
          onClick={() =>
            changePlanner((p) => setMark(p, habit, day, done ? 0 : value + 1))
          }
        >
          {done ? <Icon name="check" /> : value > 0 && value}
        </button>
      </div>
    );
  };

  return (
    <div className="card habit-week" role="table" aria-label="Неделя">
      <div role="row" className="habit-week-head">
        <span role="columnheader">Привычка</span>
        {days.map((day) => (
          <span
            role="columnheader"
            key={day}
            data-today={day === today || undefined}
          >
            {weekdayShort(day)}
          </span>
        ))}
      </div>
      {planner.habits.map((habit) => (
        <div
          role="row"
          key={habit.id}
          className="tinted"
          style={color(habit.color)}
        >
          <span role="rowheader">
            <i className="dot" />
            {habit.name}
          </span>
          {days.map((day) => cell(habit, day))}
        </div>
      ))}
    </div>
  );
}
