import { Link } from 'react-router';
import {
  habitFacts,
  markOf,
  ruleOn,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { openHabitDay } from '../model/dialogs.ts';
import { SOURCES } from '../model/words.ts';
import './habitMark.css';

interface Props {
  planner: Planner;
  habit: Habit;
  day: string;
  today: string;
}

// What a day of a habit with a journal is marked by: a mark, an entry or both
export function HabitBasis({ planner, habit, day, today }: Props) {
  const source = ruleOn(habit, day)?.source ?? 'manual';
  if (source === 'manual') return null;
  const facts = habitFacts(planner, habit, day);
  const [first] = facts;
  const { from } = SOURCES[source];
  const name = facts.length > 1 ? `${from}: ${facts.length}` : from;
  const isMarked = markOf(planner, habit, day) > 0;
  return (
    <span className="habit-basis">
      {isMarked && SOURCES.manual.from}
      {first !== undefined &&
        (source === 'gym' && facts.length > 1 ? (
          <button type="button" onClick={() => openHabitDay(habit, day)}>
            {name}
          </button>
        ) : (
          <Link
            to={
              source === 'gym'
                ? pathTo.workout(first)
                : source === 'weight'
                  ? pathTo.weight(day)
                  : pathTo.food(day, today)
            }
          >
            {name}
          </Link>
        ))}
      {!isMarked && first === undefined && 'No entries'}
    </span>
  );
}
