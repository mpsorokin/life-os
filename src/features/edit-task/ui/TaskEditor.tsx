import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  DIRECTION_IDS,
  DIRECTIONS,
  removeTask,
  saveTask,
} from '@/entities/planner/index.ts';
import { uid, useStoredValue } from '@/shared/lib/index.ts';
import { color, Dialog } from '@/shared/ui/index.ts';
import { editedTask, type TaskDraft } from '../model.ts';

const close = () => editedTask.set(null);

function TaskForm({ draft }: { draft: TaskDraft }) {
  const [task, setTask] = useState(draft);
  const patch = (change: Partial<TaskDraft>) => setTask({ ...task, ...change });
  const title = task.title.trim();

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!title) return;
    const saved = { ...task, title, id: task.id ?? uid() };
    changePlanner((planner) => saveTask(planner, saved));
    close();
  };
  const remove = (id: string) => {
    changeWithUndo((p) => removeTask(p, id), `Дело «${draft.title}» удалено`);
    close();
  };

  return (
    <form onSubmit={submit}>
      <label>
        Что сделать
        <input
          autoFocus
          value={task.title}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </label>
      {task.step && <p className="muted">Закроет шаг навыка.</p>}
      <div className="form-pair">
        <label>
          День
          <input
            type="date"
            value={task.date ?? ''}
            onChange={({ target: { value } }) =>
              patch(
                value
                  ? { date: value }
                  : { date: null, time: null, main: false },
              )
            }
          />
        </label>
        <label>
          Время
          <input
            type="time"
            disabled={!task.date}
            value={task.time ?? ''}
            onChange={(event) => patch({ time: event.target.value || null })}
          />
        </label>
      </div>
      <fieldset>
        <legend>Направление</legend>
        <div className="chips">
          {DIRECTION_IDS.map((id) => (
            <button
              type="button"
              key={id}
              className="tinted"
              style={color(DIRECTIONS[id].color)}
              aria-pressed={task.dir === id}
              onClick={() => patch({ dir: id })}
            >
              <i className="dot" />
              {DIRECTIONS[id].name}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="form-check">
        <input
          type="checkbox"
          checked={task.main ?? false}
          disabled={!task.date}
          onChange={(event) => patch({ main: event.target.checked })}
        />
        Главное дело этого дня
      </label>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={!title}>
          {task.id ? 'Сохранить' : 'Добавить'}
        </button>
        {task.id && (
          <button
            type="button"
            className="btn soft"
            onClick={() => task.id && remove(task.id)}
          >
            Удалить
          </button>
        )}
      </div>
    </form>
  );
}

// Одно окно на всё приложение: открывается через editTask() и newTask().
export function TaskEditor() {
  const draft = useStoredValue(editedTask);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Дело' : 'Новое дело'} onClose={close}>
      <TaskForm draft={draft} />
    </Dialog>
  );
}
