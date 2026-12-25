import { useState } from 'react';
import {
  changeWithUndo,
  completeGoal,
  countGoal,
  percentOf,
  progressOf,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { isDay } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

interface Props {
  goal: Goal;
  planner: Planner;
  today: string;
  onClose: () => void;
}

export default function CompleteDialog(props: Props) {
  const { goal, planner, today, onClose } = props;
  const [date, setDate] = useState(today);
  const [result, setResult] = useState('');
  const { share, problem } = countGoal(planner, goal);
  // The confirmation itself is the result: there is nothing else to count.
  const isConfirmed =
    progressOf(goal).kind === 'milestone' || problem === 'reached';
  return (
    <Dialog title={`Complete: ${goal.title}`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!isDay(date)) return;
          changeWithUndo(
            (p) =>
              completeGoal(p, goal.id, {
                date,
                result: result.trim(),
                share: isConfirmed ? 1 : share,
              }),
            `“${goal.title}” completed`,
          );
          onClose();
        }}
      >
        {!isConfirmed && share < 1 && (
          <p>
            It is at {percentOf(share)}%. It will stay at that number among the
            completed ones. Open steps and tasks are not closed.
          </p>
        )}
        <label>
          What came out of it
          <textarea
            data-autofocus=""
            value={result}
            onChange={(event) => setResult(event.target.value)}
          />
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            max={today}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!isDay(date)}>
            Complete
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
