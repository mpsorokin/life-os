import { useState } from 'react';
import {
  changePlanner,
  answered,
  linkHabit,
  saveHabit,
  usePlanner,
  type Habit,
} from '@/entities/planner/index.ts';
import { isDay, useToday } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { closeDialog } from '../model/dialogs.ts';

// Workouts used to mark this habit by its name. The user says whether they still should.
export default function LinkDialog({ id }: { id: string }) {
  const today = useToday();
  const planner = usePlanner(today);
  const [from, setFrom] = useState(today);
  const habit = planner.habits.find((one) => one.id === id);
  if (!habit) return null;
  const change = (by: (habit: Habit) => Habit, done: string) => {
    changePlanner((plan) => {
      const known = plan.habits.find((one) => one.id === id);
      return known ? saveHabit(plan, by(known)) : plan;
    }, done);
    closeDialog();
  };
  return (
    <Dialog title={`Workouts and “${habit.name}”`} onClose={closeDialog}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isDay(from))
            change(
              (known) => linkHabit(known, 'gym', from),
              'Finished workouts mark this habit now',
            );
        }}
      >
        <p>
          Finished workouts used to mark this habit because of its name. Now the
          link is chosen, so a habit can have any name. Until then workouts do
          not mark it.
        </p>
        <label>
          Go by the workouts from
          <input
            type="date"
            value={from}
            onChange={({ target }) => setFrom(target.value)}
          />
          <span>The marks that are there already stay.</span>
        </label>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!isDay(from)}>
            Connect to Gym
          </button>
          <button
            type="button"
            className="btn soft"
            onClick={() => change(answered, 'You mark this habit by hand')}
          >
            Keep by hand
          </button>
        </div>
      </form>
    </Dialog>
  );
}
