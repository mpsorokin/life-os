import { useState, type PointerEvent } from 'react';
import {
  changePlanner,
  moveCard,
  type Spot,
  type Task,
} from '@/entities/planner/index.ts';
import { startDrag, type DragPoint } from '@/shared/lib/index.ts';

export interface DraggedCard extends DragPoint {
  task: Task;
  spot: Spot | null;
}

// Columns are marked with data-column, cards with data-card. data-lane is there
// only if the board is split by projects: an empty one means no project.
function spotAt({ x, y }: DragPoint, id: string): Spot | null {
  const column = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>('[data-column]');
  if (!column?.dataset.column) return null;
  const { lane, stage } = column.dataset;
  const spot = {
    lane: lane === '' ? null : lane,
    column: column.dataset.column,
  };
  if (stage === 'done') return { ...spot, before: null }; // sorted by date
  const below = [...column.querySelectorAll<HTMLElement>('[data-card]')].find(
    (card) => {
      const box = card.getBoundingClientRect();
      return card.dataset.card !== id && y < box.top + box.height / 2;
    },
  );
  return { ...spot, before: below?.dataset.card ?? null };
}

export function useCardDrag(today: string) {
  const [dragged, setDragged] = useState<DraggedCard | null>(null);
  const grab = (event: PointerEvent, task: Task) =>
    startDrag(event, {
      onMove: (point) =>
        setDragged({ ...point, task, spot: spotAt(point, task.id) }),
      onEnd: (point) => {
        setDragged(null);
        const spot = point && spotAt(point, task.id);
        if (spot) changePlanner((p) => moveCard(p, task.id, spot, today));
      },
    });
  return { dragged, grab };
}
