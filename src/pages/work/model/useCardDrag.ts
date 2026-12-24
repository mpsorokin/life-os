import { useState, type PointerEvent } from 'react';
import {
  changePlanner,
  moveCard,
  STAGES,
  type Stage,
  type Task,
} from '@/entities/planner/index.ts';
import { startDrag, type DragPoint } from '@/shared/lib/index.ts';

export interface Spot {
  stage: Stage;
  before: string | null; // the card it lands above, null: at the end
}

export interface DraggedCard extends DragPoint {
  task: Task;
  spot: Spot | null;
}

// Columns are marked with data-stage, cards with data-card.
function spotAt({ x, y }: DragPoint, id: string): Spot | null {
  const column = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>('[data-stage]');
  const stage = STAGES.find((s) => s === column?.dataset.stage);
  if (!column || !stage) return null;
  if (stage === 'done') return { stage, before: null }; // sorted by date
  const below = [...column.querySelectorAll<HTMLElement>('[data-card]')].find(
    (card) => {
      const box = card.getBoundingClientRect();
      return card.dataset.card !== id && y < box.top + box.height / 2;
    },
  );
  return { stage, before: below?.dataset.card ?? null };
}

export function useCardDrag() {
  const [dragged, setDragged] = useState<DraggedCard | null>(null);
  const grab = (event: PointerEvent, task: Task) =>
    startDrag(event, {
      onMove: (point) =>
        setDragged({ ...point, task, spot: spotAt(point, task.id) }),
      onEnd: (point) => {
        setDragged(null);
        const spot = point && spotAt(point, task.id);
        if (spot)
          changePlanner((p) => moveCard(p, task.id, spot.stage, spot.before));
      },
    });
  return { dragged, grab };
}
