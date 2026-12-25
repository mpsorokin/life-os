import { useRef, useState } from 'react';
import { momentLabel } from '@/app/backup/momentLabel.ts';
import { startFresh } from '@/app/startFresh.ts';
import type { GymFile, GymImport, Planner } from '@/entities/planner/index.ts';
import ImportDialog from './ImportDialog.tsx';
import { labelOf, readFiles } from './importing.ts';
import TakeBackDialog from './TakeBackDialog.tsx';
import './gymImport.css';

interface Props {
  planner: Planner;
  today: string;
  onDone: () => void;
}

// Adds to the plan, while a restore replaces it.
export default function GymImportGroup({ planner, today, onDone }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<GymFile[] | null>(null);
  const [leaving, setLeaving] = useState<GymImport | null>(null);
  return (
    <div className="settings-group">
      <h4>Gym history</h4>
      <p className="muted">
        Workouts and weights from the JSON files of the old gym tracker are
        added to this planner. You see everything before it is added, and the
        files go nowhere.
      </p>
      {planner.example ? (
        <>
          <p>
            This planner still has the made-up example in it. Remove it first,
            so that it does not mix with your history. What you have added
            yourself stays.
          </p>
          <button type="button" className="btn soft" onClick={startFresh}>
            Go on without the example
          </button>
        </>
      ) : (
        <button
          type="button"
          className="btn soft"
          onClick={(event) => {
            event.currentTarget.focus(); // Safari: the dialog returns the focus here
            input.current?.click();
          }}
        >
          Import Gym history
        </button>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept=".json,application/json"
        aria-label="Gym files"
        hidden
        onChange={(event) => {
          const picked = [...(event.target.files ?? [])];
          event.target.value = ''; // the same files can be chosen again
          if (picked.length > 0) void readFiles(picked, today).then(setFiles);
        }}
      />
      {planner.imports.length > 0 && (
        <ul className="gym-imports">
          {[...planner.imports].reverse().map((batch) => (
            <li key={batch.id}>
              <span>
                {momentLabel(batch.at)}: {labelOf(batch)}
              </span>
              <button
                type="button"
                className="btn soft"
                aria-label={`Take back the import of ${momentLabel(batch.at)}`}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setLeaving(batch);
                }}
              >
                Take it back
              </button>
            </li>
          ))}
        </ul>
      )}
      {files && !planner.example && (
        <ImportDialog
          planner={planner}
          chosen={files}
          onClose={() => setFiles(null)}
          onDone={onDone}
        />
      )}
      {leaving && (
        <TakeBackDialog
          planner={planner}
          batch={leaving}
          onClose={() => setLeaving(null)}
        />
      )}
    </div>
  );
}
