import type { PointerEvent } from 'react';
import {
  changePlanner,
  moveCard,
  type Spot,
  type Task,
} from '@/entities/planner/index.ts';
import {
  elementAt,
  useDrag,
  type Dragged,
  type DragPoint,
} from '@/shared/lib/index.ts';

export type DraggedCard = Dragged<{ task: Task }, Spot | null>;

// Columns are marked with data-column, cards with data-card. data-lane is there
// only if the board is split by projects: an empty one means no project.
function spotAt(point: DragPoint, id: string): Spot | null {
  const column = elementAt(point, '[data-column]');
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
      return card.dataset.card !== id && point.y < box.top + box.height / 2;
    },
  );
  return { ...spot, before: below?.dataset.card ?? null };
}

export function useCardDrag(today: string) {
  const { dragged, grab } = useDrag<{ task: Task }, Spot | null>(
    ({ task }, spot) => {
      if (spot) changePlanner((p) => moveCard(p, task.id, spot, today));
    },
  );
  return {
    dragged,
    grab: (event: PointerEvent, task: Task) =>
      grab(event, { task }, (point) => spotAt(point, task.id)),
  };
}
