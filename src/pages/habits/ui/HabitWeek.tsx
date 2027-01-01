import {
  changePlanner,
  habitAmount,
  habitColor,
  habitShare,
  habitStart,
  habitTarget,
  habitWeek,
  isActive,
  isAssigned,
  isHabitDone,
  isPlanned,
  isWeekly,
  markOf,
  ruleOn,
  setMark,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  HabitMark,
  openHabitDay,
  weekWords,
} from '@/features/edit-habit/index.ts';
import { dayAndMonth, weekdayShort } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  habits: Habit[];
  days: string[];
  today: string;
}

const COUNTED = 10; // a larger amount is typed in its day, not counted one by one

const isByHand = (habit: Habit, day: string) =>
  !isWeekly(habit, day) &&
  (ruleOn(habit, day)?.source ?? 'manual') === 'manual';

// A plain mark is made by a tap. A journal, a goal of the week and an amount have more
// to say about a day, so they open it: a tap never takes an amount back to zero.
const opensDay = (habit: Habit, day: string) =>
  !isByHand(habit, day) || habitTarget(habit, day) > 1;

// Glasses of today are counted right in the week, without a dialog.
const isCounted = (habit: Habit, day: string) =>
  isByHand(habit, day) &&
  isActive(habit, day) &&
  habitTarget(habit, day) > 1 &&
  habitTarget(habit, day) <= COUNTED;

// A grid, not a <table>: on a phone the habit name sits above its days.
export default function HabitWeek({ planner, habits, days, today }: Props) {
  const cell = (habit: Habit, day: string) => {
    const value = habitAmount(planner, habit, day);
    const target = habitTarget(habit, day);
    const done = isHabitDone(planner, habit, day);
    const isAway = !isActive(habit, day) && day >= habitStart(habit);
    const isOpened = opensDay(habit, day);
    const isPlan = isAssigned(planner, habit, day);
    const state = isAway
      ? 'paused or archived'
      : [
          target > 1 ? `${value} of ${target}` : done ? 'done' : 'not done',
          isPlan && 'planned for this day',
        ]
          .filter(Boolean)
          .join(', ');
    // Days ahead can only be planned.
    const isLocked = isAway || (day > today && !isWeekly(habit, day));
    return (
      <div role="cell" key={day} data-today={day === today || undefined}>
        <button
          type="button"
          className="habit-cell"
          disabled={isLocked}
          data-off={!isPlanned(planner, habit, day) || undefined}
          data-plan={isPlan || undefined}
          data-done={done || undefined}
          aria-pressed={isOpened ? undefined : done}
          aria-haspopup={isOpened ? 'dialog' : undefined}
          aria-label={`${habit.name}, ${dayAndMonth(day)}: ${state}`}
          style={color(
            habitColor(habit.color),
            habitShare(planner, habit, day),
          )}
          onClick={() =>
            isOpened
              ? openHabitDay(habit, day)
              : changePlanner((p) =>
                  setMark(p, habit, day, done ? 0 : markOf(p, habit, day) + 1),
                )
          }
        >
          {done && <Icon name="check" />}
          {done ? target > 1 && <small>{value}</small> : value > 0 && value}
        </button>
      </div>
    );
  };

  const counter = (habit: Habit) => {
    const unit = ruleOn(habit, today)?.unit;
    return (
      <span className="habit-today">
        <small>
          {`Today · ${habitAmount(planner, habit, today)}/${habitTarget(habit, today)}`}
          {unit && ` ${unit}`}
        </small>
        <HabitMark planner={planner} habit={habit} day={today} />
      </span>
    );
  };

  return (
    <div className="card habit-week" role="table" aria-label="Week">
      <div role="row" className="habit-week-head">
        <span role="columnheader">Habit</span>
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
      {habits.map((habit) => {
        const week = habitWeek(planner, habit, days[0] ?? today, today);
        return (
          <div
            role="row"
            key={habit.id}
            className="tinted"
            style={color(habitColor(habit.color))}
          >
            <span role="rowheader">
              <span>
                <i className="dot" />
                {habit.name}
                {week && <small>{weekWords(week, today)}</small>}
              </span>
              {days.includes(today) &&
                isCounted(habit, today) &&
                counter(habit)}
            </span>
            {days.map((day) => cell(habit, day))}
          </div>
        );
      })}
    </div>
  );
}
