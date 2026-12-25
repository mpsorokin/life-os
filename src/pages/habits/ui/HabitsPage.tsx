import { usePlanner } from '@/entities/planner/index.ts';
import { newHabit } from '@/features/edit-habit/index.ts';
import { addDays, useDayParam, weekLabel, weekOf } from '@/shared/lib/index.ts';
import { Icon, WeekSwitch } from '@/shared/ui/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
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
          <h1>Habits</h1>
          <p className="muted">
            A missed day resets nothing: we count days, not streaks.
          </p>
        </div>
        <div className="head-actions">
          <LifestyleTabs />
          <WeekSwitch
            label={weekLabel(day)}
            onPrevious={() => openDay(addDays(day, -7))}
            onReset={() => openDay(today)}
            onNext={() => openDay(addDays(day, 7))}
            nextDisabled={last >= today}
          />
        </div>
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
          New habit
        </button>
      </div>
    </>
  );
}
