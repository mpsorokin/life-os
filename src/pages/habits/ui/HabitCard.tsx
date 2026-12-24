import {
  habitShare,
  isHabitDone,
  isPlanned,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { editHabit } from '@/features/edit-habit/index.ts';
import { addDays, dayAndMonth, plural, weekOf } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  habit: Habit;
  today: string;
}

export default function HabitCard({ planner, habit, today }: Props) {
  const from = addDays(weekOf(today)[0] ?? today, -28);
  const days = Array.from({ length: 35 }, (_, i) => addDays(from, i));
  const planned = days.filter((d) => d <= today && isPlanned(habit, d)).length;
  const done = days.filter((d) => isHabitDone(planner, habit, d)).length;
  return (
    <section className="card tinted" style={color(habit.color)}>
      <div className="card-top">
        <h2>
          <i className="dot" /> {habit.name}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label={`Изменить: ${habit.name}`}
          onClick={() => editHabit(habit)}
        >
          <Icon name="pencil" />
        </button>
      </div>
      <div className="habit-heat" aria-hidden="true">
        {days.map((day) => (
          <i
            key={day}
            title={dayAndMonth(day)}
            data-future={day > today || undefined}
            style={color(habit.color, habitShare(planner, habit, day))}
          />
        ))}
      </div>
      <p className="muted">
        {done} {plural(done, 'раз', 'раза', 'раз')} за 5 недель, планировали{' '}
        {planned}
      </p>
    </section>
  );
}
