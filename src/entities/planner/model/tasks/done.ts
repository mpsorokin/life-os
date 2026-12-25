import type { Task } from '../types.ts';

// What a hand has touched is no longer the work of a workout alone, so deleting the
// workout must not open it again.
export function byHand(task: Task): Task {
  if (task.doneBy === undefined) return task;
  const kept = { ...task };
  delete kept.doneBy;
  return kept;
}

export const withDone = (task: Task, done: boolean): Task =>
  task.done === done ? task : byHand({ ...task, done });
