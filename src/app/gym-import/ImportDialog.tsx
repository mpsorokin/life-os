import { useRef, useState } from 'react';
import { useExport } from '@/app/backup/useExport.ts';
import '@/app/backup/backup.css';
import {
  compareGym,
  gymChoices,
  importGym,
  importLabel,
  movedGoals,
  type GymChoices,
  type GymFile,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, fullDate } from '@/shared/lib/index.ts';
import { Check, Dialog } from '@/shared/ui/index.ts';
import ImportExercises from './ImportExercises.tsx';
import { addGym } from './importing.ts';
import SameDays from './SameDays.tsx';
import WeightChoices from './WeightChoices.tsx';

const SHOWN = 3; // errors of one file
const NOTHING_MADE: GymChoices = { add: {}, weights: {}, exercises: {} };
const SKETCH = { id: 'sketch', at: 0 }; // only to count the goals with
const plain = (value: number) => String(Number(value.toFixed(2)));

interface Props {
  planner: Planner;
  chosen: GymFile[];
  onClose: () => void;
  onDone: () => void;
}

// What the files would add. Until it is confirmed nothing changes.
export default function ImportDialog(props: Props) {
  const { planner, chosen, onClose, onDone } = props;
  const [files, setFiles] = useState(chosen);
  const [made, setMade] = useState(NOTHING_MADE);
  const [isKg, setKg] = useState(false);
  // The plan that the numbers were agreed on. Another tab may change it.
  const [seen, setSeen] = useState(planner);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { start, answer, warning } = useExport();
  const root = useRef<HTMLDivElement>(null);

  const damaged = files.filter(({ errors }) => errors.length > 0);
  const gaps = files
    .filter(({ errors }) => errors.length === 0)
    .flatMap(({ name, gaps: places }) =>
      places.map((gap) => `${name}: ${gap}`),
    );
  const preview = compareGym(planner, files);
  const choices = gymChoices(planner, preview, made);
  const unnamed = Object.values(choices.exercises).filter(
    ({ to }) => to === null,
  ).length;
  const isChosen = unnamed === 0;

  const workouts = preview.workouts.filter(
    ({ key }) => choices.add[key] !== false,
  );
  const items = workouts.flatMap((workout) => workout.items);
  const sets = items.reduce((sum, item) => sum + item.sets.length, 0);
  const replaced = Object.values(choices.weights).filter((kg) => kg !== null);
  const weights = preview.weights.length + replaced.length;
  const isEmpty = workouts.length + weights === 0;
  const rows = [
    [
      'Workouts',
      workouts.length,
      preview.knownWorkouts,
      preview.workouts.length - workouts.length,
    ],
    [
      'Weights',
      weights,
      preview.knownWeights,
      preview.weightChoices.length - replaced.length,
    ],
  ] as const;
  const goals =
    isChosen && !isEmpty
      ? movedGoals(planner, importGym(planner, preview, choices, SKETCH))
      : [];
  const hasChanged = seen !== planner;
  const isReady =
    damaged.length === 0 && !hasChanged && !isEmpty && isChosen && isKg;

  const reveal = (selector: string) => {
    const field = root.current?.querySelector<HTMLElement>(selector);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center' });
  };

  const add = async () => {
    setBusy(true);
    setError('');
    const reply = await addGym(planner, preview, choices);
    if (reply === '') {
      onClose();
      onDone();
      return;
    }
    setBusy(false);
    setError(reply ?? '');
  };

  return (
    <Dialog title="Import Gym history" onClose={onClose}>
      <div className="restore gym-import" ref={root}>
        <p>
          {counted(files.length - damaged.length, 'file')}
          {preview.from &&
            preview.to &&
            `, from ${fullDate(preview.from)} to ${fullDate(preview.to)}`}
          .
        </p>
        {damaged.length > 0 && (
          <section
            className="box strong gym-damaged"
            aria-label="Files with errors"
          >
            <p role="alert">
              {counted(damaged.length, 'file')} cannot be used. Correct{' '}
              {damaged.length === 1 ? 'it' : 'them'} and choose the files again,
              or go on without {damaged.length === 1 ? 'it' : 'them'}.
            </p>
            {damaged.map((file) => (
              <div key={files.indexOf(file)}>
                <b>{file.name}</b>
                {file.errors.slice(0, SHOWN).map((text) => (
                  <p key={text}>{text}</p>
                ))}
                {file.errors.length > SHOWN && (
                  <p>And {file.errors.length - SHOWN} more.</p>
                )}
                <button
                  type="button"
                  className="btn soft"
                  aria-label={`Leave out ${file.name}`}
                  onClick={() => setFiles(files.filter((f) => f !== file))}
                >
                  Leave this file out
                </button>
              </div>
            ))}
          </section>
        )}
        {!isEmpty && (
          <section className="box strong" aria-label="Before the import">
            {isChosen && isKg ? (
              <p>Everything that has to be chosen is chosen.</p>
            ) : (
              <>
                <p>To choose before the import:</p>
                <ul>
                  {!isChosen && (
                    <li>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => reveal('[data-undecided]')}
                      >
                        Which exercise it is, for {counted(unnamed, 'name')}
                      </button>
                    </li>
                  )}
                  {!isKg && (
                    <li>
                      <button
                        type="button"
                        className="link-button"
                        onClick={() => reveal('[data-kg] input')}
                      >
                        Whether the weights are in kilograms
                      </button>
                    </li>
                  )}
                </ul>
              </>
            )}
            <p className="muted">
              The rest has a usual choice already, and what the weights mean can
              be settled later. The whole import can be taken back at any time
              with Take it back in Settings, Data.
            </p>
          </section>
        )}
        <table className="number-table">
          <thead>
            <tr>
              <td />
              <th scope="col">To add</th>
              <th scope="col">Already here</th>
              <th scope="col">Left out</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...counts]) => (
              <tr key={name} data-same>
                <th scope="row">{name}</th>
                {counts.map((count, i) => (
                  <td key={i}>{count}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {workouts.length > 0 && (
          <p>
            In the new workouts: {counted(items.length, 'exercise')},{' '}
            {counted(sets, 'set')}.
          </p>
        )}
        {gaps.length > 0 && (
          <div>
            <p>These have no sets, so only they are left out:</p>
            <ul>
              {gaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </div>
        )}
        {preview.sameDay.length > 0 && (
          <SameDays
            days={preview.sameDay}
            add={choices.add}
            onChange={(patch) =>
              setMade((now) => ({ ...now, add: { ...now.add, ...patch } }))
            }
          />
        )}
        {preview.weightChoices.length > 0 && (
          <WeightChoices
            rows={preview.weightChoices}
            chosen={choices.weights}
            onChange={(date, kg) =>
              setMade((now) => ({
                ...now,
                weights: { ...now.weights, [date]: kg },
              }))
            }
          />
        )}
        {preview.exercises.length > 0 && (
          <ImportExercises
            planner={planner}
            rows={preview.exercises}
            chosen={choices.exercises}
            onChange={(key, choice) =>
              setMade((now) => ({
                ...now,
                exercises: { ...now.exercises, [key]: choice },
              }))
            }
          />
        )}
        {goals.length > 0 && (
          <div>
            <p>These goals count what is added:</p>
            <ul>
              {goals.map(({ goal, was, now, total }) => (
                <li key={goal.id}>
                  {goal.title}: {plain(was)} → {plain(now)}, the target is{' '}
                  {plain(total)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {isEmpty ? (
          <p>
            {preview.sameDay.length + preview.weightChoices.length > 0
              ? 'Nothing is chosen to be added yet.'
              : preview.knownWorkouts + preview.knownWeights > 0
                ? 'There is nothing to add: all of it is in the planner already.'
                : 'There is nothing to add.'}
          </p>
        ) : (
          <>
            <p>
              The workouts count on their own days, also in habits that go by
              the gym. Tasks, skill steps and finished reviews stay as they are.
              The files do not say how long a workout took, so its length stays
              empty.
            </p>
            <div data-kg>
              <Check checked={isKg} onChange={setKg}>
                All weights in these files are in kilograms
              </Check>
            </div>
          </>
        )}
        <button type="button" className="btn soft" onClick={() => start()}>
          Export the current planner first
        </button>
        {answer && (
          <p className="muted" role="status">
            {[answer, warning].filter(Boolean).join(' ')}
          </p>
        )}
        {hasChanged && (
          <div role="alert">
            <p>
              The plan has changed since you opened this. The numbers above are
              new, check them again.
            </p>
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                setSeen(planner);
                setError('');
              }}
            >
              Go on with the new numbers
            </button>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={!isReady || busy}
            onClick={() => void add()}
          >
            {isEmpty
              ? 'Import'
              : `Import ${importLabel(workouts.length, weights)}`}
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
