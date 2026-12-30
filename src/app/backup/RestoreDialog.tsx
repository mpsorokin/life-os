import { useEffect, useState } from 'react';
import { readDraft, SETTINGS_STORES } from '@/app/settings/draft.ts';
import {
  currentPlanner,
  lostLinks,
  runningEntry,
  summaryOf,
  type Planner,
} from '@/entities/planner/index.ts';
import { readingStore } from '@/entities/reading/index.ts';
import { timerStore, type FocusTimer } from '@/features/focus-timer/index.ts';
import {
  clockOf,
  counted,
  fullDate,
  isSame,
  timeLabel,
  toDay,
} from '@/shared/lib/index.ts';
import { Dialog, Segment, showToast } from '@/shared/ui/index.ts';
import { isRunning, withTimersStopped, type Backup } from './backup.ts';
import { momentLabel } from './momentLabel.ts';
import { previousSince, restoreBackup } from './restore.ts';
import { useExport } from './useExport.ts';
import './backup.css';

const PART_NAMES: Record<keyof typeof SETTINGS_STORES, string> = {
  profile: 'the profile',
  formats: 'date and time',
  theme: 'the theme',
  accent: 'colours',
  look: 'the look',
  calendar: 'the calendar',
  focus: 'focus',
  notifications: 'notifications',
  course: 'the Python course',
  today: 'the cards of Today',
};
const TIMERS = [
  ['stop', 'Stop it there'],
  ['go', 'Keep it running'],
] as const;

const dayOf = (day: string | null | undefined) => (day ? fullDate(day) : '–');

function timersOf(planner: Planner, timer: FocusTimer | null): string {
  const entry = runningEntry(planner);
  const since =
    entry && `since ${timeLabel(clockOf(entry.start))}, ${toDay(entry.start)}`;
  return (
    [
      entry && [entry.note || 'Tracked time', since].join(' '),
      timer?.id && (timer.rest ? 'A break' : `Focus, ${timer.length} min`),
    ]
      .filter(Boolean)
      .join('; ') || '–'
  );
}

const withTimers = (backup: Backup, timers: 'stop' | 'go') =>
  timers === 'stop' ? withTimersStopped(backup) : backup;

interface Props {
  backup: Backup;
  hasPlanner: boolean;
  onClose: () => void;
  onDone: () => void;
}

// What the backup would change. Nothing is replaced until it is confirmed.
export default function RestoreDialog(props: Props) {
  const { backup, hasPlanner, onClose, onDone } = props;
  const [timers, setTimers] = useState<'stop' | 'go'>('stop');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { start, answer, warning } = useExport();
  // When the state before the last restore was put aside. Only one is kept.
  const [previous, setPrevious] = useState<number | null>();
  const [isChecked, setChecked] = useState(false);
  useEffect(() => {
    void previousSince().then((at) => {
      setPrevious(at);
      setChecked(true);
    });
  }, []);

  const now = hasPlanner ? currentPlanner() : null;
  const before = now && summaryOf(now);
  const after = summaryOf(backup.planner);
  const rows = [
    ...after.counts
      .map(([name, count], i) => [name, before?.counts[i]?.[1] ?? 0, count])
      .filter(([, was, count]) => was || count),
    ['First day', dayOf(before?.from), dayOf(after.from)],
    ['Last day', dayOf(before?.to), dayOf(after.to)],
    [
      'Running timer',
      now ? timersOf(now, timerStore.get()) : '–',
      timersOf(backup.planner, backup.timer),
    ],
  ];
  const settings = readDraft();
  const changed = (Object.keys(PART_NAMES) as (keyof typeof PART_NAMES)[])
    .filter((part) => !isSame(settings[part], backup.settings[part]))
    .map((part) => PART_NAMES[part]);
  const lost = lostLinks(backup.planner);
  if (backup.reading && !isSame(backup.reading, readingStore.get()))
    changed.push('reading progress, bookmarks, favorites and reader settings');

  const replace = async () => {
    setBusy(true);
    setError('');
    try {
      await restoreBackup(withTimers(backup, timers));
      onClose();
      onDone();
      showToast(`The planner of ${momentLabel(backup.created)} is back`);
    } catch (reason) {
      setBusy(false);
      setError(reason instanceof Error ? reason.message : 'It did not work.');
    }
  };

  return (
    <Dialog title="Restore the planner" onClose={onClose}>
      <div className="restore">
        <p>
          The copy was made on {momentLabel(backup.created)}, version{' '}
          {backup.version}.
          {backup.example && ' It has made-up data of the example in it.'}
        </p>
        <table className="number-table">
          <thead>
            <tr>
              <td />
              <th scope="col">Now</th>
              <th scope="col">After</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, was, will]) => (
              <tr key={name} data-same={was === will || undefined}>
                <th scope="row">{name}</th>
                <td>{before ? was : '–'}</td>
                <td>{will}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {changed.length > 0
            ? `These settings change too: ${changed.join(', ')}.`
            : 'The settings stay the same.'}
        </p>
        {lost > 0 && (
          <p>
            {counted(lost, 'link')} in the copy {lost === 1 ? 'leads' : 'lead'}{' '}
            to deleted entries. The planner works without them.
          </p>
        )}
        {isRunning(backup) && (
          <fieldset>
            <legend>
              A timer was running when the copy was made. Its time counts once
              either way.
            </legend>
            <Segment options={TIMERS} value={timers} onChange={setTimers} />
          </fieldset>
        )}
        <p>
          The copy takes the place of the whole plan, the settings and the
          history on this device.
          {before &&
            ' What is here now is put aside, and you can bring it back from Data and backup.'}
        </p>
        {!isChecked && (
          <p className="muted" role="status">
            Looking whether an earlier planner is put aside…
          </p>
        )}
        {isChecked && previous === undefined && (
          <p>
            <b>
              This browser did not say whether an earlier planner is put aside.
              If there is one, it will be gone: only one is kept.
            </b>
          </p>
        )}
        {typeof previous === 'number' && (
          <p>
            <b>
              The planner put aside on {momentLabel(previous)} will be gone:
              only one is kept.
            </b>
          </p>
        )}
        {before && (
          <button type="button" className="btn soft" onClick={() => start()}>
            Export the current planner first
          </button>
        )}
        {answer && (
          <p className="muted" role="status">
            {[answer, warning].filter(Boolean).join(' ')}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={busy || !isChecked}
            onClick={() => void replace()}
          >
            Replace the planner
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Dialog>
  );
}
