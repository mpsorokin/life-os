import { useEffect, useState } from 'react';
import { lastExportStore } from '@/app/backup/backup.ts';
import { momentLabel } from '@/app/backup/momentLabel.ts';
import RestoreButton from '@/app/backup/RestoreButton.tsx';
import { bringBackPrevious, previousSince } from '@/app/backup/restore.ts';
import { useExport } from '@/app/backup/useExport.ts';
import FoodImportGroup from '@/app/food-import/FoodImportGroup.tsx';
import GymImportGroup from '@/app/gym-import/GymImportGroup.tsx';
import { startFresh } from '@/app/startFresh.ts';
import { readHistory, usePlanner } from '@/entities/planner/index.ts';
import {
  counted,
  fullDate,
  storedBytes,
  unsavedStore,
  useStoredValue,
  useToday,
} from '@/shared/lib/index.ts';
import { showToast } from '@/shared/ui/index.ts';
import DeleteDialog from './DeleteDialog.tsx';
import type { SectionId } from './sections.ts';
import TablesGroup from './TablesGroup.tsx';

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

interface HistoryFacts {
  count: number;
  since: string | null;
  bytes: number;
}

// undefined: not known yet, null: the browser does not keep it
function useHistoryFacts() {
  const [facts, setFacts] = useState<HistoryFacts | null>();
  useEffect(() => {
    readHistory().then(
      (changes) =>
        setFacts({
          count: changes.length,
          since: changes[0]?.day ?? null,
          bytes: JSON.stringify(changes).length,
        }),
      () => setFacts(null),
    );
  }, []);
  return facts;
}

function historyLabel(facts: HistoryFacts | null): string {
  if (!facts) return 'this browser does not keep it';
  if (!facts.since) return 'empty, it starts with your next change';
  return `${counted(facts.count, 'change')} since ${fullDate(facts.since)}, ${sizeLabel(facts.bytes)}. When a task was done before that day is not known`;
}

interface Props {
  onOpen: (section: SectionId) => void;
  onClose: () => void;
}

export default function DataSection({ onOpen, onClose }: Props) {
  const today = useToday();
  const planner = usePlanner(today);
  const unsaved = useStoredValue(unsavedStore).length > 0;
  const lastExport = useStoredValue(lastExportStore);
  const history = useHistoryFacts();
  const { start, answer, warning } = useExport();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  // null: nothing was put aside
  const [previous, setPrevious] = useState<number | null>(null);
  // null: the browser does not say
  const [kept, setKept] = useState<boolean | null>(null);
  useEffect(() => {
    void previousSince().then(setPrevious);
    // Not there over plain http, although the types say it always is.
    const storage = navigator.storage as StorageManager | undefined;
    storage?.persisted?.().then(setKept, () => {});
  }, []);

  const bringBack = async () => {
    try {
      await bringBackPrevious();
      onClose();
      showToast('The previous planner is back');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'It did not work.');
    }
  };

  return (
    <>
      <p>
        Everything is stored in this browser, on this device. Clearing the data
        of the browser deletes the planner, so keep a backup elsewhere.
      </p>
      {unsaved && (
        <p role="alert">
          The last changes are only in this tab: the browser did not store them.
        </p>
      )}
      <dl className="settings-facts">
        <dt>In the planner</dt>
        <dd>
          {[
            counted(planner.tasks.length, 'task'),
            counted(planner.goals.length, 'goal'),
            counted(planner.workouts.length, 'workout'),
          ].join(', ')}
          {planner.example && ', with the made-up data of the example'}
        </dd>
        <dt>Takes</dt>
        <dd>{sizeLabel(storedBytes())}</dd>
        {history !== undefined && (
          <>
            <dt>History of changes, for future reports</dt>
            <dd>{historyLabel(history)}</dd>
          </>
        )}
        <dt>Last backup</dt>
        <dd>
          {lastExport === null
            ? 'none from this browser'
            : `download started on ${momentLabel(lastExport)}`}
        </dd>
        {kept !== null && (
          <>
            <dt>If the device runs out of space</dt>
            <dd>
              {kept
                ? 'the browser keeps the planner'
                : 'the browser may delete the planner. An installed app is safer'}
            </dd>
          </>
        )}
      </dl>
      <div className="settings-group">
        <h4>Backup</h4>
        <p className="muted">
          One file with the plan, the settings and the history. It holds
          personal details and invoices, so keep it where others cannot open it.
        </p>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => start()}>
            Export all data
          </button>
          <RestoreButton hasPlanner onDone={onClose} />
        </div>
        {answer && (
          <p className="muted" role="status">
            {answer}
          </p>
        )}
        {warning && <p role="alert">{warning}</p>}
        {previous !== null && (
          <>
            <p className="muted">
              The planner that was here before the last restore was put aside on{' '}
              {momentLabel(previous)}. Bringing it back puts the present one
              aside.
            </p>
            <button
              type="button"
              className="btn soft"
              onClick={() => void bringBack()}
            >
              Bring it back
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      <GymImportGroup planner={planner} today={today} onDone={onClose} />
      <FoodImportGroup planner={planner} onDone={onClose} />
      <TablesGroup today={today} />
      <div className="settings-group">
        <h4>Starting again</h4>
        {planner.example && (
          <button
            type="button"
            className="btn soft"
            onClick={() => {
              onClose();
              startFresh();
            }}
          >
            Remove only the example
          </button>
        )}
        <button
          type="button"
          className="btn soft"
          onClick={() => onOpen('appearance')}
        >
          Reset only the appearance
        </button>
        <button
          type="button"
          className="btn soft"
          onClick={(event) => {
            event.currentTarget.focus(); // Safari: the dialog returns the focus here
            setDeleting(true);
          }}
        >
          Delete all local data
        </button>
      </div>
      {deleting && (
        <DeleteDialog
          planner={planner}
          onClose={() => setDeleting(false)}
          onDone={onClose}
        />
      )}
    </>
  );
}
