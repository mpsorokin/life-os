import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  boardOf,
  changePlanner,
  moveCard,
  type Lane,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { toDay } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { DraggedCard } from '../model/useCardDrag.ts';
import BoardCard from './BoardCard.tsx';

const SHOWN_DONE = 8;

// The card is drawn anew in another column, so the focus has to follow it.
const focusCard = (id: string) =>
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"] button`)
      ?.focus(),
  );

interface Props {
  planner: Planner;
  now: Date;
  lane: Lane;
  name?: string; // tells the lanes apart if there are several
  dragged: DraggedCard | null;
  onGrab: (event: PointerEvent, task: Task) => void;
}

// Columns of one project, of tasks without a project or of everything
export default function BoardLane(props: Props) {
  const { planner, now, lane, name, dragged, onGrab } = props;
  const today = toDay(now);
  const [allDone, setAllDone] = useState(false);
  const columns = boardOf(planner, today, lane);

  const moveByKey = (event: KeyboardEvent, task: Task, at: number) => {
    const column = columns[at];
    if (!column) return;
    const index = column.cards.findIndex((card) => card.id === task.id);
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const move = (to: string, before: string | null) => {
      event.preventDefault();
      changePlanner((p) =>
        moveCard(p, task.id, { lane, column: to, before }, today),
      );
      focusCard(task.id);
    };
    if (side) {
      const next = columns[at + side];
      if (next) move(next.id, next.cards[0]?.id ?? null);
    } else if (column.stage === 'done') return;
    else if (event.key === 'ArrowUp' && index > 0)
      move(column.id, column.cards[index - 1]?.id ?? null);
    else if (event.key === 'ArrowDown' && index < column.cards.length - 1)
      move(column.id, column.cards[index + 2]?.id ?? null);
  };

  return (
    <div
      className="board"
      data-drag-scroll
      style={{ '--columns': columns.length } as CSSProperties}
    >
      {columns.map(({ cards, ...column }, at) => {
        const spot =
          dragged?.spot?.column === column.id && dragged.spot.lane === lane
            ? dragged.spot
            : null;
        const done = column.stage === 'done';
        const shown = done && !allDone ? cards.slice(0, SHOWN_DONE) : cards;
        return (
          <section
            key={column.id}
            className="board-column"
            aria-label={name ? `${name}: ${column.name}` : column.name}
            data-column={column.id}
            data-stage={column.stage}
            data-lane={lane === null ? '' : lane}
            data-over={spot ? '' : undefined}
          >
            <div className="card-top">
              <h2>{column.name}</h2>
              <span>{cards.length}</span>
            </div>
            <ul>
              {shown.map((task) => (
                <BoardCard
                  key={task.id}
                  planner={planner}
                  task={task}
                  now={now}
                  column={column.name}
                  moving={dragged?.task.id === task.id}
                  landing={spot?.before === task.id}
                  onGrab={(event) => onGrab(event, task)}
                  onKeyDown={(event) => moveByKey(event, task, at)}
                />
              ))}
              {spot && !spot.before && !done && (
                <li className="board-line" aria-hidden="true" />
              )}
            </ul>
            {done
              ? cards.length > SHOWN_DONE && (
                  <button
                    type="button"
                    className="add"
                    onClick={() => setAllDone(!allDone)}
                  >
                    {allDone
                      ? 'Свернуть'
                      : `Показать ещё ${cards.length - SHOWN_DONE}`}
                  </button>
                )
              : !dragged && (
                  <button
                    type="button"
                    className="add"
                    aria-label={`Добавить в «${column.name}»${name ? `, ${name}` : ''}`}
                    onClick={() =>
                      newTask(null, {
                        project: lane ?? undefined,
                        doing: column.stage === 'doing',
                        column: lane === undefined ? undefined : column.id,
                      })
                    }
                  >
                    <Icon name="plus" />
                    Добавить
                  </button>
                )}
          </section>
        );
      })}
    </div>
  );
}
