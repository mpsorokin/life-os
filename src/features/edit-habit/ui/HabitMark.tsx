import {
  changePlanner,
  habitFacts,
  habitTarget,
  isHabitDone,
  markOf,
  setMark,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import { CheckButton } from '@/shared/ui/index.ts';
import './habitMark.css';

interface Props {
  planner: Planner;
  habit: Habit;
  day: string;
  onMark?: () => void;
}

const TYPED = 10; // a larger amount is typed as well
const BIG_STEP = 5;

// The mark made by hand: a checkbox or an amount. A workout ticks the box by itself, and
// only the mark can be taken away here, not the workout.
export function HabitMark({ planner, habit, day, onMark }: Props) {
  const target = habitTarget(habit, day);
  const value = markOf(planner, habit, day);
  const mark = (next: (value: number) => number) => {
    onMark?.();
    changePlanner((p) => setMark(p, habit, day, next(markOf(p, habit, day))));
  };
  if (target === 1) {
    const isByJournal =
      value === 0 && habitFacts(planner, habit, day).length > 0;
    return (
      <span className="habit-mark">
        <CheckButton
          checked={isHabitDone(planner, habit, day)}
          disabled={isByJournal}
          label={habit.name}
          onToggle={() => mark((now) => (now > 0 ? 0 : 1))}
        />
      </span>
    );
  }
  const step = target >= 2 * TYPED ? BIG_STEP : 1;
  return (
    <span className="habit-mark">
      <button
        type="button"
        className="step"
        aria-label={`${habit.name}: ${step > 1 ? `${step} ` : ''}less`}
        disabled={value === 0}
        onClick={() => mark((now) => now - step)}
      >
        −
      </button>
      {target > TYPED && (
        <input
          key={value}
          className="field"
          type="number"
          inputMode="numeric"
          min="0"
          aria-label={`${habit.name}: how much`}
          defaultValue={value}
          onBlur={({ target: { value: text } }) => {
            const typed = Math.max(0, Math.round(Number(text) || 0));
            if (typed !== value) mark(() => typed);
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            event.currentTarget.blur();
          }}
        />
      )}
      <button
        type="button"
        className="step"
        aria-label={`${habit.name}: ${step > 1 ? `${step} ` : ''}more`}
        onClick={() => mark((now) => now + step)}
      >
        +
      </button>
    </span>
  );
}
