import { useState } from 'react';
import {
  addBreak,
  changeWithUndo,
  saveHabit,
  setWeekGoals,
  shortWeeks,
  usePlanner,
  type Habit,
  type HabitBreak,
} from '@/entities/planner/index.ts';
import {
  addDays,
  fullDate,
  isDay,
  mondayOf,
  useToday,
} from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { closeDialog } from '../model/dialogs.ts';
import { agreedGoals, type Goals } from '../model/weekGoals.ts';
import WeekGoals from './WeekGoals.tsx';

interface Props {
  id: string;
  kind: HabitBreak['kind'];
}

// Puts a habit aside, for some days or until it is restored
export default function BreakDialog({ id, kind }: Props) {
  const today = useToday();
  const planner = usePlanner(today);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 6));
  const [goals, setGoals] = useState<Goals>({});
  const habit = planner.habits.find((one) => one.id === id);
  if (!habit) return null;

  const isPause = kind === 'pause';
  const isReady = isDay(from) && (!isPause || (isDay(to) && to >= from));
  const withBreak = (one: Habit) =>
    addBreak(one, { kind, from, to: isPause ? to : null });
  const weeks = isReady
    ? shortWeeks(planner, withBreak(habit), today).filter(
        ({ monday }) => monday >= mondayOf(from),
      )
    : [];
  const save = () => {
    changeWithUndo(
      (plan) => {
        const known = plan.habits.find((one) => one.id === id);
        return known
          ? saveHabit(
              plan,
              setWeekGoals(withBreak(known), agreedGoals(weeks, goals)),
            )
          : plan;
      },
      isPause
        ? `“${habit.name}” is paused until ${fullDate(to)}`
        : `“${habit.name}” is archived`,
    );
    closeDialog();
  };
  return (
    <Dialog
      title={`${isPause ? 'Pause' : 'Archive'}: ${habit.name}`}
      onClose={closeDialog}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isReady) save();
        }}
      >
        <p className="muted">
          {isPause
            ? 'These days ask for nothing and are not counted as missed. What is written down stays.'
            : 'From this day on it is not offered, and there are no reminders. Its history stays under Archived, in goals and in reports.'}
        </p>
        <div className="form-pair">
          <label>
            {isPause ? 'First day' : 'From'}
            <input
              type="date"
              value={from}
              onChange={({ target }) => setFrom(target.value)}
            />
          </label>
          {isPause && (
            <label>
              Last day
              <input
                type="date"
                min={from}
                value={to}
                onChange={({ target }) => setTo(target.value)}
              />
            </label>
          )}
        </div>
        <WeekGoals weeks={weeks} chosen={goals} onChange={setGoals} />
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!isReady}>
            {isPause ? 'Pause' : 'Archive'}
          </button>
          <button type="button" className="btn soft" onClick={closeDialog}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
