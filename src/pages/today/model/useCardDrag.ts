import { useState, type PointerEvent } from 'react';
import type { CardKey } from '@/entities/account/index.ts';
import { startDrag, type DragPoint } from '@/shared/lib/index.ts';

export interface DraggedCard extends DragPoint {
  key: CardKey;
  over: string | null; // the card whose place it takes if dropped now
}

const cardAt = ({ x, y }: DragPoint) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-card]')?.dataset
    .card ?? null;

// The order changes only on the drop: if the cards moved apart under the
// pointer, it would be over another one at once.
export function useCardDrag(onDrop: (key: CardKey, over: string) => void) {
  const [dragged, setDragged] = useState<DraggedCard | null>(null);
  const grab = (event: PointerEvent, key: CardKey) =>
    startDrag(event, {
      onMove: (point) => setDragged({ ...point, key, over: cardAt(point) }),
      onEnd: (point) => {
        setDragged(null);
        const over = point && cardAt(point);
        if (over && over !== key) onDrop(key, over);
      },
    });
  return { dragged, grab };
}
