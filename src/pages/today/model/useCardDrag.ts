import type { PointerEvent } from 'react';
import type { CardKey } from '@/entities/account/index.ts';
import {
  elementAt,
  useDrag,
  type Dragged,
  type DragPoint,
} from '@/shared/lib/index.ts';

// The place is the card that would give its place up.
export type DraggedCard = Dragged<{ key: CardKey }, string | null>;

const cardAt = (point: DragPoint) =>
  elementAt(point, '[data-card]')?.dataset.card ?? null;

// The order changes only on the drop: if the cards moved apart under the
// pointer, it would be over another one at once.
export function useCardDrag(onDrop: (key: CardKey, over: string) => void) {
  const { dragged, grab } = useDrag<{ key: CardKey }, string | null>(
    ({ key }, over) => {
      if (over && over !== key) onDrop(key, over);
    },
  );
  return {
    dragged,
    grab: (event: PointerEvent, key: CardKey) => grab(event, { key }, cardAt),
  };
}
