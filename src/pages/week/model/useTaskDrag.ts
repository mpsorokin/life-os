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

// Days and the inbox are marked with data-drop: a date, or '' for the inbox.
export function dropDate({ x, y }: DragPoint): string | null | undefined {
  const target = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>('[data-drop]');
  return target ? target.dataset.drop || null : undefined;
}

// Dropping on a day keeps the time of the task.
export const placeOnDay =
  (task: Task): PlaceAt =>
  (point) => {
    const date = dropDate(point);
    return date === undefined ? null : { date, time: task.time };
  };
