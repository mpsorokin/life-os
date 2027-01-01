import { Link } from 'react-router';
import { profileStore, weightLabel } from '@/entities/account/index.ts';
import {
  assignHabit,
  changePlanner,
  foodOn,
  habitAmount,
  habitColor,
  habitFacts,
  habitStart,
  habitTarget,
  habitWeek,
  isActive,
  isAssigned,
  isHabitDone,
  markOf,
  ruleOn,
  usePlanner,
  workoutTitle,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  fullDate,
  longDate,
  useStoredValue,
  useToday,
} from '@/shared/lib/index.ts';
import { color, Dialog, Icon } from '@/shared/ui/index.ts';
import { closeDialog } from '../model/dialogs.ts';
import { SOURCES, weekWords } from '../model/words.ts';
import { HabitMark } from './HabitMark.tsx';
import './habitMark.css';

interface Entry {
  id: string;
  title: string;
  to: string;
}

// One day of a habit: its mark, the entries it goes by and the plan for the day
export default function HabitDay({ id, day }: { id: string; day: string }) {
  const today = useToday();
  const planner = usePlanner(today);
  const habit = planner.habits.find((one) => one.id === id);
  if (!habit) return null;
  return (
    <Dialog title={habit.name} onClose={closeDialog}>
      <Day planner={planner} habit={habit} day={day} today={today} />
    </Dialog>
  );
}

function Day(props: {
  planner: Planner;
  habit: Habit;
  day: string;
  today: string;
}) {
  const { planner, habit, day, today } = props;
  const { units } = useStoredValue(profileStore);
  const rule = ruleOn(habit, day);
  const source = rule?.source ?? 'manual';
  const facts = habitFacts(planner, habit, day);
  const target = habitTarget(habit, day);
  const week = habitWeek(planner, habit, day, today);
  const isOn = isActive(habit, day);
  const isBefore = day < habitStart(habit);
  const isPlan = isAssigned(planner, habit, day);

  const entries = facts.map((fact): Entry => {
    if (source === 'gym') {
      const workout = planner.workouts.find((one) => one.id === fact);
      return {
        id: fact,
        title: workout ? workoutTitle(workout) : 'Workout',
        to: pathTo.workout(fact),
      };
    }
    if (source === 'weight')
      return {
        id: fact,
        title: weightLabel(planner.weights[day] ?? 0, units),
        to: pathTo.weight(day),
      };
    return {
      id: fact,
      title: foodOn(planner, day).find((log) => log.id === fact)?.name ?? '',
      to: pathTo.food(day, today),
    };
  });

  return (
    <div className="habit-day tinted" style={color(habitColor(habit.color))}>
      <p className="muted">
        {longDate(day)}
        {week && isOn && `. In the week ${weekWords(week, today)}`}
      </p>
      {isBefore && (
        <p className="muted">
          The habit is counted from {fullDate(habitStart(habit))}. A mark here
          moves that to this day.
        </p>
      )}
      {!isOn && !isBefore && (
        <p>
          The habit is paused or archived on this day, so it is not counted.
        </p>
      )}
      {day <= today && (isOn || isBefore) && (
        <div className="habit-day-mark">
          <b>
            {target > 1
              ? `${habitAmount(planner, habit, day)} of ${target} ${rule?.unit ?? ''}`
              : isHabitDone(planner, habit, day)
                ? [
                    markOf(planner, habit, day) > 0 && SOURCES.manual.from,
                    facts.length > 0 && SOURCES[source].from,
                  ]
                    .filter(Boolean)
                    .join(', ')
                : 'Not done'}
          </b>
          <HabitMark planner={planner} habit={habit} day={day} />
        </div>
      )}
      {source !== 'manual' && day <= today && isOn && (
        <section aria-label="Entries">
          {entries.length === 0 && <p className="muted">No entries</p>}
          <ul>
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link to={entry.to} onClick={closeDialog}>
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
          {entries.length > 0 && (
            <p className="muted">
              An entry marks the day by itself. To take that away, correct the
              entry.
            </p>
          )}
        </section>
      )}
      {week && isOn && (
        <button
          type="button"
          className="add"
          onClick={() =>
            changePlanner((plan) => assignHabit(plan, habit.id, day, !isPlan))
          }
        >
          <Icon name={isPlan ? 'x' : 'calendar-days'} />
          {isPlan ? 'Remove from day' : 'Plan for this day'}
        </button>
      )}
    </div>
  );
}
