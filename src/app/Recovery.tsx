import { useEffect, useState } from 'react';
import { exportRaw } from '@/app/backup/backup.ts';
import {
  bringBackPrevious,
  previousSince,
  startOver,
} from '@/app/backup/restore.ts';
import { momentLabel } from '@/app/backup/momentLabel.ts';
import RestoreButton from '@/app/backup/RestoreButton.tsx';
import '@/app/backup/backup.css';
import type { PlanProblem } from '@/entities/planner/index.ts';

const REASONS: Record<Exclude<PlanProblem, 'closed'>, string> = {
  broken: 'What is stored in this browser is damaged.',
  unknown:
    'What is stored in this browser has a form that this version does not know. It may come from a newer version.',
};

// The plan is there, but the browser does not open the place where it is.
function Closed() {
  return (
    <main className="card recovery">
      <h1>The planner did not open</h1>
      <p>
        This browser did not open the storage that holds the plan. Nothing has
        been deleted. Reload the page. If that does not help, close the browser
        and open it again.
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
    </main>
  );
}

// Shown instead of the app when the stored plan cannot be read. The plan stays as
// it is until the user decides.
export default function Recovery({ problem }: { problem: PlanProblem }) {
  return problem === 'closed' ? (
    <Closed />
  ) : (
    <Unread reason={REASONS[problem]} />
  );
}

function Unread({ reason: why }: { reason: string }) {
  const [file, setFile] = useState('');
  const [sure, setSure] = useState(false);
  const [previous, setPrevious] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    void previousSince().then((at) => setPrevious(at ?? null));
  }, []);
  const orSay = (work: Promise<void>) =>
    void work.catch((reason: unknown) =>
      setError(reason instanceof Error ? reason.message : 'It did not work.'),
    );
  return (
    <main className="card recovery">
      <h1>The planner cannot be read</h1>
      <p>
        {why} Nothing has been deleted or written over. First save the data as
        it is: it may be possible to repair it.
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => setFile(exportRaw())}
      >
        Download the data as it is
      </button>
      {file && (
        <p className="muted" role="status">
          The download of {file} has started. Check that the file is there.
        </p>
      )}
      <h2>Then</h2>
      <RestoreButton hasPlanner={false} onDone={() => {}} />
      {previous !== null && (
        <button
          type="button"
          className="btn soft"
          onClick={() => orSay(bringBackPrevious())}
        >
          Bring back the planner put aside on {momentLabel(previous)}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {sure ? (
        <>
          <p role="alert">
            This deletes the plan that cannot be read. The settings stay.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => orSay(startOver())}
            >
              Delete it and start over
            </button>
            <button
              type="button"
              className="btn soft"
              onClick={() => setSure(false)}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="add" onClick={() => setSure(true)}>
          Start over without it
        </button>
      )}
    </main>
  );
}
