import { usePlanner } from '@/entities/planner/index.ts';
import { newHabit } from '@/features/edit-habit/index.ts';
import {
  addDays,
  dayAndMonth,
  useDayParam,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon, WeekSwitch } from '@/shared/ui/index.ts';
import HabitCard from './HabitCard.tsx';
import HabitWeek from './HabitWeek.tsx';
import './habits.css';

export default function HabitsPage() {
  const { today, day: asked, openDay } = useDayParam();
  const planner = usePlanner(today);
  const day = asked > today ? today : asked;
  const days = weekOf(day);
  const last = days[6] ?? day;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Привычки</h1>
          <p className="muted">
            Пропуск ничего не обнуляет, считаем дни, а не серию.
          </p>
        </div>
        <WeekSwitch
          label={`${dayAndMonth(days[0] ?? day)} – ${dayAndMonth(last)}`}
          onPrevious={() => openDay(addDays(day, -7))}
          onReset={() => openDay(today)}
          onNext={() => openDay(addDays(day, 7))}
          nextDisabled={last >= today}
        />
      </div>
      {planner.habits.length > 0 && (
        <HabitWeek planner={planner} days={days} today={today} />
      )}
      <div className="habit-cards">
        {planner.habits.map((habit) => (
          <HabitCard
            key={habit.id}
            planner={planner}
            habit={habit}
            today={today}
          />
        ))}
        <button
          type="button"
          className="habit-new"
          onClick={() => newHabit(today, planner.habits.length)}
        >
          <Icon name="plus" />
          Новая привычка
        </button>
      </div>
    </>
  );
}
