import { useState } from 'react';
import { useExport } from '@/app/backup/useExport.ts';
import {
  conflictStore,
  settleConflicts,
  unsavedStore,
  useStoredValue,
} from '@/shared/lib/index.ts';

// This tab could not store its changes, and another one has stored its own.
function TwoVersions({ onExport }: { onExport: (other: boolean) => void }) {
  const [full, setFull] = useState(false);
  return (
    <>
      <p>
        <b>There are two versions of the planner.</b> The changes made here were
        not stored, and another tab has stored its own. Save both copies, then
        choose the one to go on with. The other one is deleted.
      </p>
      <button type="button" className="btn" onClick={() => onExport(false)}>
        Export this tab
      </button>
      <button type="button" className="btn" onClick={() => onExport(true)}>
        Export the other tab
      </button>
      <button
        type="button"
        className="btn soft"
        onClick={() =>
          void settleConflicts('this').then((done) => setFull(!done))
        }
      >
        Go on with this tab
      </button>
      <button
        type="button"
        className="btn soft"
        onClick={() => void settleConflicts('other')}
      >
        Go on with the other tab
      </button>
      {full && (
        <p>
          The browser still does not store this version. Nothing has changed.
        </p>
      )}
    </>
  );
}

// Stays while something could not be written to the device.
export default function UnsavedNotice() {
  const unsaved = useStoredValue(unsavedStore);
  const conflicts = useStoredValue(conflictStore);
  const { start, answer, warning } = useExport();
  if (unsaved.length === 0) return null;
  return (
    <div className="notice unsaved" role="alert">
      {conflicts.length > 0 ? (
        <TwoVersions onExport={(other) => start(other ? 'other' : 'this')} />
      ) : (
        <>
          <p>
            <b>The changes are only in this tab for now.</b> The browser has no
            room for them or does not let the planner store data. Save a copy
            before you close the tab.
          </p>
          <button type="button" className="btn" onClick={() => start()}>
            Export now
          </button>
        </>
      )}
      {answer && <p>{[answer, warning].filter(Boolean).join(' ')}</p>}
    </div>
  );
}
