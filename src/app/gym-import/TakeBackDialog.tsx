import { useState } from 'react';
import { momentLabel } from '@/app/backup/momentLabel.ts';
import '@/app/backup/backup.css';
import Check from '@/app/settings/Check.tsx';
import {
  importLabel,
  leftOf,
  type GymImport,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { takeBack } from './importing.ts';

interface Props {
  planner: Planner;
  batch: GymImport;
  onClose: () => void;
}

// Takes away what is still as it was imported. What was changed since stays, unless
// the user says so.
export default function TakeBackDialog({ planner, batch, onClose }: Props) {
  const [also, setAlso] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = leftOf(planner, batch);
  const returned = left.weights.filter(
    (date) => batch.weights[date]?.was !== null,
  ).length;
  const changed = [
    ...left.changedWorkouts.map(({ id, date, name }) => ({
      id,
      label: `Delete “${name}” of ${fullDate(date)}`,
    })),
    ...left.changedWeights.map(({ date, was, kg }) => ({
      id: date,
      label: `${fullDate(date)}: ${was === null ? `delete ${kg} kg` : `put ${was} kg in place of ${kg} kg`}`,
    })),
  ];

  const go = async () => {
    setBusy(true);
    const answer = await takeBack(planner, batch, also);
    if (answer === '') return onClose();
    setBusy(false);
    setError(answer ?? 'The plan has just changed. Check it and press again.');
  };

  return (
    <Dialog title="Take the import back" onClose={onClose}>
      <div className="restore">
        <p>The import was made on {momentLabel(batch.at)}.</p>
        <p>
          {left.workouts.length + left.weights.length > 0
            ? `This goes away: ${importLabel(left.workouts.length, left.weights.length)}.`
            : 'Nothing is left as it was imported.'}
          {returned > 0 &&
            ` Where a weight was replaced, the one before it comes back: ${returned}.`}
        </p>
        {changed.length > 0 && (
          <fieldset>
            <legend>
              You have changed these since then. They stay if you do not mark
              them.
            </legend>
            {changed.map(({ id, label }) => (
              <Check
                key={id}
                checked={also.includes(id)}
                onChange={(isMarked) =>
                  setAlso(
                    isMarked
                      ? [...also, id]
                      : also.filter((other) => other !== id),
                  )
                }
              >
                {label}
              </Check>
            ))}
          </fieldset>
        )}
        <p>The rest of the plan stays. The files can be imported again.</p>
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => void go()}
          >
            Take it back
          </button>
          <button
            type="button"
            className="btn soft"
            data-autofocus
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
