import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  boardOf,
  changePlanner,
  changeWithUndo,
  moveCard,
  type FilledColumn,
  type Lane,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { planDay, useMedia } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { DraggedCard } from '../model/useCardDrag.ts';
import BoardCard from './BoardCard.tsx';
import { ColumnMenu, MoveMenu } from './BoardMenus.tsx';

const SHOWN_DONE = 8;
const ONE_COLUMN = '(max-width: 800px)'; // board.css: the others are off the screen

// The card is drawn anew in another column, so the focus has to follow it.
const focusCard = (id: string) =>
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"] button`)
      ?.focus(),
  );

type Menu =
  | { kind: 'columns'; from: string }
  | { kind: 'move'; from: string; task: Task };

interface Props {
  planner: Planner;
  now: Date;
  lane: Lane;
  name?: string; // tells the lanes apart if there are several
  dragged: DraggedCard | null;
  onGrab: (event: PointerEvent, task: Task) => void;
}

const FEW = 5; // cards, with which Add in the head is still close

// Columns of one project, of tasks without a project or of everything
export default function BoardLane(props: Props) {
  const { planner, now, lane, name, dragged, onGrab } = props;
  const today = planDay(now);
  const [allDone, setAllDone] = useState(false);
  const columns = boardOf(planner, today, lane);
  const [menu, setMenu] = useState<Menu | null>(null);
  const isNarrow = useMedia(ONE_COLUMN);
  const board = useRef<HTMLDivElement>(null);
  const closeMenu = () => setMenu(null);

  const columnAt = (id: string) =>
    board.current?.querySelector<HTMLElement>(
      `[data-column="${CSS.escape(id)}"]`,
    );
  // After the dialog has closed and given the focus back
  const showColumn = (id: string) => {
    closeMenu();
    requestAnimationFrame(() => {
      const column = columnAt(id);
      column?.querySelector('button')?.focus({ preventScroll: true });
      // Sideways only: the page stays where it is, however long the column.
      const { left, width } = column?.getBoundingClientRect() ?? {};
      const box = board.current?.getBoundingClientRect();
      if (box && left !== undefined && width !== undefined)
        board.current?.scrollBy({
          left: left + width / 2 - (box.left + box.width / 2),
        });
    });
  };
  // The board stays where it is, for the next card of the same column.
  const moveByMenu = (task: Task, from: string, to: FilledColumn) => {
    const cards = columns.find(({ id }) => id === from)?.cards ?? [];
    const at = cards.findIndex(({ id }) => id === task.id);
    const next = cards[at + 1] ?? cards[at - 1];
    closeMenu();
    const spot = { lane, column: to.id, before: to.cards[0]?.id ?? null };
    changeWithUndo(
      (p) => moveCard(p, task.id, spot, today),
      `“${task.title}” moved to ${to.name}`,
    );
    requestAnimationFrame(() => {
      const card =
        next &&
        columnAt(from)?.querySelector(
          `[data-card="${CSS.escape(next.id)}"] .board-more`,
        );
      const target = card ?? columnAt(from)?.querySelector('button');
      if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    });
  };
  const addTo = (column: Pick<FilledColumn, 'id' | 'stage'>) =>
    newTask(null, {
      project: lane ?? undefined,
      onBoard: true,
      doing: column.stage === 'doing',
      column: lane === undefined ? undefined : column.id,
    });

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
      ref={board}
      className="board"
      data-drag-scroll
      data-moving={dragged ? '' : undefined}
      style={{ '--columns': columns.length } as CSSProperties}
    >
      {columns.map(({ cards, ...column }, at) => {
        const spot =
          dragged?.place?.column === column.id && dragged.place.lane === lane
            ? dragged.place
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
              <h2>
                {isNarrow ? (
                  <button
                    type="button"
                    className="board-name"
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      event.currentTarget.focus(); // Safari does not
                      setMenu({ kind: 'columns', from: column.id });
                    }}
                  >
                    {column.name}
                    <Icon name="chevron-down" />
                  </button>
                ) : (
                  column.name
                )}
              </h2>
              <span>{cards.length}</span>
              {!done && (
                <button
                  type="button"
                  className="pill board-add"
                  aria-label={`Add to “${column.name}”${name ? `, ${name}` : ''}`}
                  onClick={() => addTo(column)}
                >
                  <Icon name="plus" />
                  Add
                </button>
              )}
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
                  onMenu={() =>
                    setMenu({ kind: 'move', from: column.id, task })
                  }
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
                      ? 'Show less'
                      : `Show ${cards.length - SHOWN_DONE} more`}
                  </button>
                )
              : !dragged &&
                cards.length > FEW && (
                  <button
                    type="button"
                    className="add"
                    aria-label={`Add a task to “${column.name}”${name ? `, ${name}` : ''}`}
                    onClick={() => addTo(column)}
                  >
                    <Icon name="plus" />
                    Add
                  </button>
                )}
          </section>
        );
      })}
      {menu?.kind === 'columns' && (
        <ColumnMenu
          columns={columns}
          current={menu.from}
          onChoose={showColumn}
          onClose={closeMenu}
        />
      )}
      {menu?.kind === 'move' && (
        <MoveMenu
          task={menu.task}
          columns={columns}
          from={menu.from}
          onMove={(to) => moveByMenu(menu.task, menu.from, to)}
          onClose={closeMenu}
        />
      )}
    </div>
  );
}
