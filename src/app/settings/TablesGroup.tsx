import { useState } from 'react';
import { fileName } from '@/app/backup/backup.ts';
import {
  currentPlanner,
  doneTimes,
  readHistory,
  tasksTable,
  workoutsTable,
} from '@/entities/planner/index.ts';
import {
  addDays,
  daysBetween,
  downloadFile,
  isDay,
  monthStart,
  toCsv,
  type Cell,
} from '@/shared/lib/index.ts';

const LONGEST = 3660; // days

// Tables for a spreadsheet, for a chosen period
export default function TablesGroup({ today }: { today: string }) {
  const [from, setFrom] = useState(() => monthStart(today));
  const [to, setTo] = useState(() => addDays(monthStart(today, 1), -1));
  const valid =
    isDay(from) && isDay(to) && from <= to && daysBetween(from, to) <= LONGEST;
  const save = (name: string, rows: Cell[][]) =>
    downloadFile(
      fileName(`life-os-${name}`, 'csv'),
      toCsv(rows),
      'text/csv;charset=utf-8',
    );
  const saveTasks = async () => {
    // Without the history the tasks have no time of completion.
    const changes = await readHistory().catch(() => []);
    save('tasks', tasksTable(currentPlanner(), from, to, doneTimes(changes)));
  };
  return (
    <div className="settings-group">
      <h4>Tables for a spreadsheet</h4>
      <p className="muted">
        CSV files to look at and count. They cannot be restored. Tasks without a
        day or a week are left out.
      </p>
      <div className="form-pair">
        <label>
          From
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>
      {!valid && (
        <p role="alert">
          The period has to end after it starts, within ten years.
        </p>
      )}
      <div className="form-actions">
        <button
          type="button"
          className="btn soft"
          disabled={!valid}
          onClick={() => void saveTasks()}
        >
          Tasks
        </button>
        <button
          type="button"
          className="btn soft"
          disabled={!valid}
          onClick={() =>
            save('workouts', workoutsTable(currentPlanner(), from, to))
          }
        >
          Workouts
        </button>
      </div>
    </div>
  );
}
