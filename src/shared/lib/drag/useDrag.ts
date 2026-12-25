import { useState, type PointerEvent } from 'react';
import { startDrag, type DragPoint } from './startDrag.ts';

export type Dragged<Item extends object, Place> = DragPoint &
  Item & { place: Place }; // where it lands if dropped now

// The element with this selector under a point of the screen
export const elementAt = ({ x, y }: DragPoint, selector: string) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>(selector) ?? null;

// Keeps what is dragged and where it would land. The caller says how a point on
// the screen turns into a place and what a drop does.
export function useDrag<Item extends object, Place>(
  onDrop: (item: Item, place: Place) => void,
) {
  const [dragged, setDragged] = useState<Dragged<Item, Place> | null>(null);
  const grab = (
    event: PointerEvent,
    item: Item,
    placeAt: (point: DragPoint) => Place,
  ) =>
    startDrag(event, {
      onMove: (point) =>
        setDragged({ ...item, x: point.x, y: point.y, place: placeAt(point) }),
      onEnd: (point) => {
        setDragged(null);
        if (point) onDrop(item, placeAt(point));
      },
    });
  return { dragged, grab };
}
