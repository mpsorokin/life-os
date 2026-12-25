import type { PointerEvent, RefObject } from 'react';
import {
  atMinute,
  SNAP,
  snapLength,
  snapStart,
  spanOf,
  type Task,
} from '@/entities/planner/index.ts';
import { lengthOnGrid, moveTask } from '@/features/edit-task/index.ts';
import {
  DAY,
  useDrag,
  type Dragged,
  type DragPoint,
} from '@/shared/lib/index.ts';
import type { Ribbon } from './ribbon.ts';

export type RibbonMode = 'move' | 'start' | 'end';

interface RibbonPlace {
  start: number | null; // null: over the "no time" tray
  minutes: number;
}
export type RibbonDrag = Dragged<{ task: Task }, RibbonPlace>;

interface Options {
  day: string;
  ribbon: Ribbon;
  step: number;
  track: RefObject<HTMLElement | null>;
}

// The minute of the ribbon under a point of the screen
export function minuteUnder(ribbon: Ribbon, track: Element, x: number) {
  const box = track.getBoundingClientRect();
  return ribbon.minuteAt((x - box.left) / box.width);
}

// Moves a task along the ribbon or pulls one of its edges
export function useRibbonDrag({ day, ribbon, step, track }: Options) {
  const { from, to } = ribbon;
  const { dragged, grab } = useDrag<{ task: Task }, RibbonPlace>(
    ({ task }, { start, minutes }) =>
      moveTask(task, {
        date: day,
        ...(start === null ? { time: null } : atMinute(start)),
        minutes,
      }),
  );

  const start = (event: PointerEvent, task: Task, mode: RibbonMode) => {
    const box = track.current;
    if (!box) return;
    event.stopPropagation();
    const span = spanOf(task);
    const minutes = span ? span.end - span.start : lengthOnGrid(task);
    const minuteAt = (x: number) => minuteUnder(ribbon, box, x);
    // Keep the grabbed spot under the pointer.
    const held = span && (mode === 'end' ? span.end : span.start);
    const offset = held === null ? SNAP : minuteAt(event.clientX) - held;

    grab(event, { task }, (point: DragPoint): RibbonPlace => {
      const minute = minuteAt(point.x) - offset;
      if (span && mode === 'end')
        return {
          start: span.start,
          minutes: snapLength(
            minute - span.start,
            span.start,
            step,
            Math.max(DAY, to),
          ),
        };
      if (span && mode === 'start') {
        const first = Math.min(
          snapStart(minute, step, from, to, step),
          span.end - step,
        );
        return { start: first, minutes: span.end - first };
      }
      const below = point.y > box.getBoundingClientRect().bottom;
      return {
        start: below ? null : snapStart(minute, minutes, from, to, step),
        minutes,
      };
    });
  };
  return { drag: dragged, grab: start };
}
