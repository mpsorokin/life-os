import type { FilledColumn, Task } from '@/entities/planner/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';

// Where a card may go, for a finger: without dragging and without its form
export function MoveMenu(props: {
  task: Task;
  columns: FilledColumn[];
  from: string; // the column it stands in
  onMove: (column: FilledColumn) => void;
  onClose: () => void;
}) {
  const { task, columns, from, onMove, onClose } = props;
  const isLinked = task.step !== undefined || task.goal !== undefined;
  return (
    <Dialog title="Move to" onClose={onClose}>
      <p className="muted board-moved">{task.title}</p>
      <div className="board-menu">
        {columns
          .filter(({ id }) => id !== from)
          .map((column) => (
            <button
              type="button"
              key={column.id}
              onClick={() => onMove(column)}
            >
              <Icon name={column.stage === 'done' ? 'check' : 'arrow-right'} />
              <span>
                {column.name}{' '}
                {isLinked && column.stage === 'done' && !task.done && (
                  <small>· completes task and step</small>
                )}
              </span>
            </button>
          ))}
      </div>
    </Dialog>
  );
}

// The columns with their numbers, where only one of them fits the screen
export function ColumnMenu(props: {
  columns: FilledColumn[];
  current: string;
  onChoose: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog title="Columns" onClose={props.onClose}>
      <div className="board-menu">
        {props.columns.map(({ id, name, cards }) => (
          <button
            type="button"
            key={id}
            aria-current={id === props.current || undefined}
            onClick={() => props.onChoose(id)}
          >
            <span>{name}</span>
            <small>{cards.length}</small>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
