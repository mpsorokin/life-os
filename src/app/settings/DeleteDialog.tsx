import { useState } from 'react';
import { deleteEverything } from '@/app/backup/restore.ts';
import { useExport } from '@/app/backup/useExport.ts';
import '@/app/backup/backup.css';
import { summaryOf, type Planner } from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Dialog, showToast } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  onClose: () => void;
  onDone: () => void;
}

export default function DeleteDialog({ planner, onClose, onDone }: Props) {
  const { start, answer, warning } = useExport();
  const total = summaryOf(planner).counts.reduce((sum, [, n]) => sum + n, 0);
  const [error, setError] = useState('');
  const remove = async () => {
    let all: boolean;
    try {
      all = await deleteEverything();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'It did not work.');
      return;
    }
    onClose();
    onDone();
    showToast(
      all
        ? 'Everything is deleted from this browser'
        : 'The plan and the settings are deleted. The browser did not open the history',
    );
  };
  return (
    <Dialog title="Delete all local data" onClose={onClose}>
      <div className="restore">
        <p>This deletes from this browser, for good:</p>
        <ul>
          <li>
            the whole plan, {counted(total, 'entry', 'entries')}: tasks, goals,
            habits, workouts, weight, projects, time and invoices;
          </li>
          <li>the profile, the picture and all settings;</li>
          <li>the history of changes;</li>
          <li>the planner put aside by the last restore.</li>
        </ul>
        <p>
          Files you have downloaded and other devices are not touched. The app
          then starts with the example.
        </p>
        <button type="button" className="btn soft" onClick={() => start()}>
          Export all data first
        </button>
        {answer && (
          <p className="muted" role="status">
            {[answer, warning].filter(Boolean).join(' ')}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => void remove()}>
            Delete everything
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
