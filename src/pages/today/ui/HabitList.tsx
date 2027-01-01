import { Link } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import { useState } from 'react';
import {
  habitWeek,
  habitsOn,
  isAssigned,
  isHabitDone,
  isWeekly,
  weeklyHabitsOn,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { newHabit } from '@/features/edit-habit/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import HabitRow from './HabitRow.tsx';
import './habitList.css';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

// Those of the week that have reached their goal are folded, unless one was marked just
// now: it should not run away from under the finger.
function ThisWeek({ planner, day, today }: Props) {
  const [isOpen, setOpen] = useState(false);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const habits = weeklyHabitsOn(planner, day);
  if (habits.length === 0) return null;
  const isReached = (habit: Habit) =>
    habitWeek(planner, habit, day, today)?.left === 0;
  const isShown = (habit: Habit) =>
    !isReached(habit) ||
    touched.has(habit.id) ||
    (isAssigned(planner, habit, day) && !isHabitDone(planner, habit, day));
  const folded = habits.filter((habit) => !isShown(habit));
  const rows = (list: Habit[]) => (
    <ul className="habits">
      {list.map((habit) => (
        <HabitRow
          key={habit.id}
          planner={planner}
          habit={habit}
          day={day}
          today={today}
          onMark={() => setTouched(new Set([...touched, habit.id]))}
        />
      ))}
    </ul>
  );
  return (
    <section className="habits-week" aria-label="Habits of this week">
      <h3>
        This week
        <span>
          {habits.filter(isReached).length} of {counted(habits.length, 'goal')}
        </span>
      </h3>
      {rows(habits.filter(isShown))}
      {folded.length > 0 && (
        <>
          <button
            type="button"
            className="add"
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
          >
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
            Reached this week: {folded.length}
          </button>
          {isOpen && rows(folded)}
        </>
      )}
    </section>
  );
}

export default function HabitList({ planner, day, today }: Props) {
  const habits = habitsOn(planner, day);
  const fixed = habits.filter((habit) => !isWeekly(habit, day));
  const done = habits.filter((h) => isHabitDone(planner, h, day)).length;
  return (
    <section className="card" aria-label="Habits">
      <div className="card-top">
        <h2>Habits</h2>
        <span>
          {done} of {habits.length}
        </span>
        <Link className="add" to={PATHS.habits + '?day=' + day}>
          All habits
          <Icon name="chevron-right" />
        </Link>
      </div>
      {fixed.length === 0 && (
        <p className="muted">No habits are set for this day.</p>
      )}
      <ul className="habits">
        {fixed.map((habit) => (
          <HabitRow
            key={habit.id}
            planner={planner}
            habit={habit}
            day={day}
            today={today}
          />
        ))}
      </ul>
      <ThisWeek key={day} planner={planner} day={day} today={today} />
      <button
        type="button"
        className="add"
        onClick={() => newHabit(today, planner.habits.length)}
      >
        <Icon name="plus" />
        Add a habit
      </button>
    </section>
  );
}
