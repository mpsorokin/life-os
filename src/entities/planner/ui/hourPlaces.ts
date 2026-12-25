// Where things are on the hour grid: a point of the screen → a day and a minute,
// a time span → the place of its block.
import type { CSSProperties } from 'react';
import { weekOf, type DragPoint } from '@/shared/lib/index.ts';
import { color } from '@/shared/ui/index.ts';
import type { HourScale, Span } from '../model/schedule.ts';

export interface Spot {
  date: string;
  minute: number;
}

// The day and the minute under a point of the screen
export function spotAt(
  field: HTMLElement | null,
  day: string,
  scale: HourScale,
  { x, y }: DragPoint,
): Spot | null {
  if (!field) return null;
  const rect = field.getBoundingClientRect();
  const column = Math.floor(((x - rect.left) / rect.width) * 7);
  return {
    date: weekOf(day)[Math.min(Math.max(column, 0), 6)] ?? day,
    minute: scale.minuteAt((y - rect.top) / rect.height),
  };
}

export const blockStyle = (
  tint: string,
  scale: HourScale,
  block: Span & { column: number; lane: number; lanes: number },
) =>
  ({
    ...color(tint),
    '--column': block.column,
    '--lane': block.lane,
    '--lanes': block.lanes,
    top: `${scale.share(block.start)}%`,
    height: `${scale.share(block.end) - scale.share(block.start)}%`,
  }) as CSSProperties;
