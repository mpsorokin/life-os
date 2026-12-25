import { useState, type PointerEvent } from 'react';
import type { Place, Task } from '@/entities/planner/index.ts';
import { moveTask } from '@/features/edit-task/index.ts';
import { startDrag, type DragPoint } from '@/shared/lib/index.ts';

export interface Dragged extends DragPoint {
  task: Task;
  place: Place | null; // null: dropping here changes nothing
  resize: boolean;
}

type PlaceAt = (point: DragPoint) => Place | null;

// Keeps the dragged task and where it would land. Views only say how a point
// on the screen turns into a place.
export function useTaskDrag() {
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const drag = (
    event: PointerEvent,
    task: Task,
    placeAt: PlaceAt,
    resize = false,
  ) =>
    startDrag(event, {
      onMove: (point) =>
        setDragged({ ...point, task, resize, place: placeAt(point) }),
      onEnd: (point) => {
        setDragged(null);
        const place = point && placeAt(point);
        if (place) moveTask(task, place);
      },
    });
  return { dragged, drag };
}

// Places are marked with data-drop: a day, a week («week:» and its Monday)
// or '' for the inbox.
export const WEEK = 'week:';

function dropAt({ x, y }: DragPoint): string | undefined {
  const target = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>('[data-drop]');
  return target?.dataset.drop;
}

// Dropping on a day keeps the time of the task.
export const placeOnDay =
  (task: Task): PlaceAt =>
  (point) => {
    const drop = dropAt(point);
    if (drop === undefined) return null;
    if (drop.startsWith(WEEK))
      return { date: null, week: drop.slice(WEEK.length), time: null };
    return { date: drop || null, time: task.time };
  };
