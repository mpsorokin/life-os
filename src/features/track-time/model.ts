import {
  changePlanner,
  currentPlanner,
  entryMinutes,
  findProject,
  lengthLabel,
  runningEntry,
  startEntry,
  stopEntry,
  type Planner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';

// What the timer runs for, null: it does not run
export function runningName(planner: Planner): string | null {
  const entry = runningEntry(planner);
  if (!entry) return null;
  const project = findProject(planner, entry.project);
  return entry.note || project?.name || 'Without a description';
}

// Starts a new entry. The one that ran stops at the same moment, and how long it was is
// said, because its bar is gone.
export const startTracking = (
  what: Pick<TimeEntry, 'project' | 'note' | 'task'>,
) => {
  const entry = { ...what, id: uid() };
  const now = Date.now();
  const before = currentPlanner();
  const old = runningEntry(before);
  const spent = old && entryMinutes({ ...old, end: now });
  changePlanner(
    (planner) => startEntry(planner, entry, now),
    old && `“${runningName(before)}” stopped at ${lengthLabel(spent ?? 0)}`,
  );
};

export const stopTracking = () => {
  const now = Date.now();
  changePlanner((planner) => stopEntry(planner, now));
};
