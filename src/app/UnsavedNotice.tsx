import { useExport } from '@/app/backup/useExport.ts';
import { unsavedStore, useStoredValue } from '@/shared/lib/index.ts';

// Stays while something could not be written to the device.
export default function UnsavedNotice() {
  const unsaved = useStoredValue(unsavedStore);
  const { start, answer, warning } = useExport();
  if (unsaved.length === 0) return null;
  return (
    <div className="notice unsaved" role="alert">
      <p>
        <b>The changes are only in this tab for now.</b> The browser has no room
        for them or does not let the planner store data. Save a copy before you
        close the tab.
      </p>
      <button type="button" className="btn" onClick={start}>
        Export now
      </button>
      {answer && <p>{[answer, warning].filter(Boolean).join(' ')}</p>}
    </div>
  );
}
