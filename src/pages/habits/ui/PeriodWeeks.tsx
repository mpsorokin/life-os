import {
  habitResult,
  isHabitDone,
  type Habit,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  addDays,
  counted,
  mondayOf,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  habit: Habit;
  range: { from: string; to: string };
  today: string;
  onOpen: (day: string) => void;
  onClose: () => void;
}

// The weeks of a period, the last one first. Each opens in the table of the page.
export default function PeriodWeeks(props: Props) {
  const { planner, habit, range, today, onOpen, onClose } = props;
  const mondays: string[] = [];
  for (let at = mondayOf(range.to); at >= mondayOf(range.from);)
    at = addDays(mondays[mondays.push(at) - 1] ?? at, -7);
  const words = (monday: string) => {
    const result = habitResult(planner, habit, monday, today);
    if (result) return `${result.done} of ${counted(result.total, 'day')}`;
    const done = weekOf(monday).filter((day) =>
      isHabitDone(planner, habit, day),
    ).length;
    return done > 0 ? counted(done, 'day') : 'Not counted';
  };
  return (
    <Dialog title={habit.name} onClose={onClose}>
      <p className="muted">The whole weeks that the period touches</p>
      <ul className="habit-weeks">
        {mondays.map((monday) => (
          <li key={monday}>
            <button
              type="button"
              onClick={() =>
                onOpen(monday === mondayOf(today) ? today : monday)
              }
            >
              {weekLabel(monday)}
              <span>{words(monday)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
