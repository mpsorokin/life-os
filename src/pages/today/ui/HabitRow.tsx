import {
  habitAmount,
  habitShare,
  habitTarget,
  habitWeek,
  isAssigned,
  isHabitDone,
  ruleOn,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  askHabit,
  HabitBasis,
  HabitMark,
  openHabitDay,
  weekWords,
} from '@/features/edit-habit/index.ts';
import { color } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  habit: Habit;
  day: string;
  today: string;
  onMark?: () => void;
}

// A habit on one day. One of any days of the week has its week under the name.
export default function HabitRow(props: Props) {
  const { planner, habit, day, today, onMark } = props;
  const target = habitTarget(habit, day);
  const week = habitWeek(planner, habit, day, today);
  const about = [
    target > 1 &&
      `${habitAmount(planner, habit, day)} of ${target} ${ruleOn(habit, day)?.unit ?? ''}`.trim(),
    week && weekWords(week, today),
    isAssigned(planner, habit, day) && 'planned for this day',
  ]
    .filter(Boolean)
    .join('; ');
  return (
    <li
      className="tinted"
      style={color(habit.color, habitShare(planner, habit, day))}
      data-done={isHabitDone(planner, habit, day) || undefined}
    >
      <div>
        {week ? (
          <button
            type="button"
            className="habit-open"
            title="Plan for this day and more"
            onClick={() => openHabitDay(habit, day)}
          >
            <b>{habit.name}</b>
          </button>
        ) : (
          <b>{habit.name}</b>
        )}
        {about && <span>{about}</span>}
        <HabitBasis planner={planner} habit={habit} day={day} today={today} />
        {habit.suggest && (
          <button
            type="button"
            className="habit-ask"
            onClick={() => askHabit('link', habit)}
          >
            Workouts do not mark it yet: set up
          </button>
        )}
      </div>
      <HabitMark planner={planner} habit={habit} day={day} onMark={onMark} />
    </li>
  );
}
