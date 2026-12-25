import { useState } from 'react';
import { exportBackup, type Exported } from './backup.ts';

// A button that downloads a backup, and what came of it
export function useExport() {
  const [done, setDone] = useState<Exported | null>(null);
  const start = () => void exportBackup().then(setDone);
  const answer = done
    ? `The download of ${done.file} has started. Check that the file is there: the planner cannot see it.`
    : '';
  return { start, answer, warning: done?.warning ?? null };
}
