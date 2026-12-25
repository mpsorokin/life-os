import { useState, type SubmitEvent } from 'react';
import {
  changeWithUndo,
  DEFAULT_COLUMNS,
  saveProject,
  type BoardColumn,
  type Project,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';

interface Props {
  project: Project;
  onClose: () => void;
}

// Columns of one project: names, order and what they mean on the common board.
// The last one closes tasks and always stays.
export default function ColumnsEditor({ project, onClose }: Props) {
  const [columns, setColumns] = useState(project.columns ?? DEFAULT_COLUMNS);
  const open = columns.filter((column) => column.stage !== 'done');
  const ready = columns.every((column) => column.name.trim());

  const patch = (id: string, change: Partial<BoardColumn>) =>
    setColumns(columns.map((c) => (c.id === id ? { ...c, ...change } : c)));
  const swap = (at: number, to: number) => {
    const next = [...columns];
    const [column] = next.splice(at, 1);
    if (column) next.splice(to, 0, column);
    setColumns(next);
  };
  const add = () =>
    setColumns([
      ...open,
      { id: uid(), name: '', stage: 'doing' },
      ...columns.filter((column) => column.stage === 'done'),
    ]);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!ready) return;
    const saved = columns.map((c) => ({ ...c, name: c.name.trim() }));
    changeWithUndo(
      (planner) => saveProject(planner, { ...project, columns: saved }),
      `${project.name}: колонки изменены`,
    );
    onClose();
  };

  return (
    <Dialog title={`Колонки: ${project.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <ul className="columns-list">
          {columns.map((column, at) => {
            const label = column.name || `колонка ${at + 1}`;
            const done = column.stage === 'done';
            return (
              <li key={column.id}>
                <label>
                  {done
                    ? 'Последняя колонка, закрывает дела'
                    : `Колонка ${at + 1}`}
                  <input
                    autoFocus={!column.name}
                    value={column.name}
                    onChange={(event) =>
                      patch(column.id, { name: event.target.value })
                    }
                  />
                </label>
                {!done && (
                  <>
                    <label>
                      <select
                        aria-label={`На общей доске: ${label}`}
                        value={column.stage}
                        onChange={({ target: { value } }) =>
                          patch(column.id, {
                            stage: value === 'todo' ? 'todo' : 'doing',
                          })
                        }
                      >
                        <option value="todo">Не начато</option>
                        <option value="doing">В работе</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Выше: ${label}`}
                      disabled={at === 0}
                      onClick={() => swap(at, at - 1)}
                    >
                      <Icon name="chevron-up" />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Ниже: ${label}`}
                      disabled={at === open.length - 1}
                      onClick={() => swap(at, at + 1)}
                    >
                      <Icon name="chevron-down" />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Убрать: ${label}`}
                      disabled={open.length === 1}
                      onClick={() =>
                        setColumns(columns.filter((c) => c.id !== column.id))
                      }
                    >
                      <Icon name="x" />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className="add" onClick={add}>
          <Icon name="plus" />
          Ещё колонка
        </button>
        <p className="muted">
          Дела из убранной колонки останутся на доске и перейдут в другую.
        </p>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!ready}>
            Сохранить
          </button>
          <button
            type="button"
            className="btn soft"
            onClick={() => setColumns(DEFAULT_COLUMNS)}
          >
            Как обычно
          </button>
        </div>
      </form>
    </Dialog>
  );
}
