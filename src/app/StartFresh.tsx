import { useState, type ReactNode } from 'react';
import { useExport } from '@/app/backup/useExport.ts';
import '@/app/backup/backup.css';
import {
  changeWithUndo,
  cleanStart,
  ownInExample,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, planDay } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

const SHOWN = 5; // names of changed entries

const clean = () =>
  changeWithUndo(
    (planner) => cleanStart(planner, planDay(Date.now())),
    'Example removed. The habits, the roadmaps and your own entries stay',
  );

interface DialogProps {
  planner: Planner;
  onClose: () => void;
  onDone: () => void;
}

// What stays and what goes, before anything is removed
function StartFreshDialog({ planner, onClose, onDone }: DialogProps) {
  const { start, answer, warning } = useExport();
  const { weights, marks, steps, entries, changed } = ownInExample(planner);
  const marked = Object.values(marks).flatMap((day) => Object.keys(day)).length;
  const planned = Object.keys(planner.habitDays).length;
  const stays = [
    [entries, 'entry', 'entries'],
    [Object.keys(weights).length, 'measurement of the weight', 'measurements'],
    [marked, 'mark of a habit', 'marks of habits'],
    [planned, 'day with planned habits', 'days with planned habits'],
    [steps.length, 'step of the roadmaps', 'steps of the roadmaps'],
  ] as const;
  const mine = stays.filter(([count]) => count > 0);
  const reviews = planner.reviews.length;
  return (
    <Dialog title="Remove the example" onClose={onClose}>
      <div className="restore">
        {mine.length > 0 && (
          <div>
            <p>What you have written yourself stays:</p>
            <ul>
              {mine.map(([count, one, many]) => (
                <li key={one}>{counted(count, one, many)}</li>
              ))}
            </ul>
          </div>
        )}
        <p>
          The made-up tasks, workouts, goals, projects, marks and measurements
          go. The habits and the roadmaps stay as a starting point.
        </p>
        {(changed.length > 0 || reviews > 0) && (
          <div>
            <p>
              <b>These go too:</b>
            </p>
            <ul>
              {changed.length > 0 && (
                <li>
                  {counted(changed.length, 'made-up entry', 'made-up entries')}{' '}
                  that you have changed: {changed.slice(0, SHOWN).join(', ')}
                  {changed.length > SHOWN &&
                    ` and ${changed.length - SHOWN} more`}
                </li>
              )}
              {reviews > 0 && (
                <li>
                  {counted(reviews, 'weekly review')}, because the made-up tasks
                  were counted in {reviews === 1 ? 'it' : 'them'}
                </li>
              )}
            </ul>
          </div>
        )}
        <button type="button" className="btn soft" onClick={() => start()}>
          Export all data first
        </button>
        {answer && (
          <p className="muted" role="status">
            {[answer, warning].filter(Boolean).join(' ')}
          </p>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              onClose();
              onDone();
              clean();
            }}
          >
            Remove the example
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}

// Whether the user has put into the example something worth asking about
function isTouched(planner: Planner): boolean {
  const { weights, marks, steps, entries, changed } = ownInExample(planner);
  return (
    entries + steps.length + changed.length + planner.reviews.length > 0 ||
    [weights, marks, planner.habitDays].some(
      (days) => Object.keys(days).length > 0,
    )
  );
}

interface Props {
  planner: Planner;
  className?: string;
  onDone?: () => void;
  children: ReactNode;
}

// Removes the example: at once while it is untouched, else after a look at what goes.
export default function StartFresh(props: Props) {
  const { planner, className, onDone = () => {}, children } = props;
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={(event) => {
          if (isTouched(planner)) {
            event.currentTarget.focus(); // Safari: the dialog returns the focus here
            setAsking(true);
            return;
          }
          onDone();
          clean();
        }}
      >
        {children}
      </button>
      {asking && (
        <StartFreshDialog
          planner={planner}
          onClose={() => setAsking(false)}
          onDone={onDone}
        />
      )}
    </>
  );
}
