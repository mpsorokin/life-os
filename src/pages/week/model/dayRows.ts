import {
  byTime,
  eventEntries,
  taskEntries,
  type Entry,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';

export interface DayRows {
  timed: Entry[]; // events and tasks together, by their start
  untimed: Task[];
}

// A day in the order it goes. The start is counted inside the day of the plan, so what
// comes after midnight is last. Of two with the same start the event stands first.
export function dayRows(planner: Planner, day: string, tasks: Task[]): DayRows {
  const sorted = [...tasks].sort(byTime);
  return {
    timed: [...eventEntries(planner, day), ...taskEntries(sorted)].sort(
      (a, b) => a.start - b.start,
    ),
    untimed: sorted.filter((task) => !task.time),
  };
}
