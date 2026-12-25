import type { PointerEvent } from 'react';
import type { Place, Task } from '@/entities/planner/index.ts';
import { moveTask } from '@/features/edit-task/index.ts';
import {
  elementAt,
  useDrag,
  type Dragged,
  type DragPoint,
} from '@/shared/lib/index.ts';

interface Item {
  task: Task;
  resize: boolean;
}
type PlaceAt = (point: DragPoint) => Place | null; // null: nothing changes here

export type DraggedTask = Dragged<Item, Place | null>;

// Views only say how a point on the screen turns into a place.
export function useTaskDrag() {
  const { dragged, grab } = useDrag<Item, Place | null>(({ task }, place) => {
    if (place) moveTask(task, place);
  });
  const drag = (
    event: PointerEvent,
    task: Task,
    placeAt: PlaceAt,
    resize = false,
  ) => grab(event, { task, resize }, placeAt);
  return { dragged, drag };
}

// Places are marked with data-drop: a day, a week (“week:” and its Monday)
// or '' for the inbox.
export const WEEK = 'week:';

// Dropping on a day keeps the time of the task.
export const placeOnDay =
  (task: Task): PlaceAt =>
  (point) => {
    const drop = elementAt(point, '[data-drop]')?.dataset.drop;
    if (drop === undefined) return null;
    if (drop.startsWith(WEEK))
      return { date: null, week: drop.slice(WEEK.length), time: null };
    return { date: drop || null, time: task.time, night: task.night };
  };
