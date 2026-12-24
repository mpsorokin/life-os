import {
  changePlanner,
  startEntry,
  stopEntry,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';

export const startTracking = (
  what: Pick<TimeEntry, 'project' | 'note' | 'task'>,
) => {
  const entry = { ...what, id: uid() };
  const now = Date.now();
  changePlanner((planner) => startEntry(planner, entry, now));
};

export const stopTracking = () => {
  const now = Date.now();
  changePlanner((planner) => stopEntry(planner, now));
};
