import { useState, type ReactNode, type SubmitEvent } from 'react';
import {
  activeProjects,
  changePlanner,
  changeWithUndo,
  DIRECTION_IDS,
  DIRECTIONS,
  endRepeat,
  lengthLabel,
  minutesOf,
  removeTask,
  repeatOf,
  repeatTask,
  ruleLabel,
  saveTask,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  addDays,
  mondayOf,
  toDay,
  uid,
  useNow,
  useStoredValue,
  weekdayOf,
  weekLabel,
} from '@/shared/lib/index.ts';
import { color, Dialog } from '@/shared/ui/index.ts';
import { editedTask, type TaskDraft } from '../model.ts';
import RepeatFields from './RepeatFields.tsx';

const close = () => editedTask.set(null);

const LENGTHS = [15, 30, 45, 60, 75, 90, 120, 180, 240];

const KINDS = { day: 'В день', week: 'За неделю', none: 'Без даты' };
type Kind = keyof typeof KINDS;
const KIND_IDS = Object.keys(KINDS) as Kind[];

interface Props {
  extra?: (task: Task) => ReactNode; // shown for a saved task
}

function TaskForm({ draft, extra }: Props & { draft: TaskDraft }) {
  const [task, setTask] = useState(draft);
  // Kept apart from the date: the field is empty while a date is being typed.
  const [kind, setKind] = useState<Kind>(
    draft.date ? 'day' : draft.week ? 'week' : 'none',
  );
  const patch = (change: Partial<TaskDraft>) => setTask({ ...task, ...change });
  const title = task.title.trim();
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const repeat = repeatOf(planner, draft.id);
  const [rule, setRule] = useState(repeat?.rule ?? null);
  const [until, setUntil] = useState(repeat?.until ?? null);
  // An occurrence is changed alone or together with all later ones.
  const [alone, setAlone] = useState(true);
  const single = repeat !== undefined && alone;
  const week = task.week ?? mondayOf(task.date ?? today);
  const start = kind === 'day' ? task.date : kind === 'week' ? week : null;
  const projects = planner.projects.filter(
    (project) =>
      activeProjects(planner).includes(project) || project.id === task.project,
  );
  const minutes = minutesOf(task);
  // A length set by dragging may not be in the list.
  const lengths = LENGTHS.includes(minutes)
    ? LENGTHS
    : [...LENGTHS, minutes].sort((a, b) => a - b);

  const weeks = [0, 7, 14, 21, 28].map((n) => addDays(mondayOf(today), n));
  if (!weeks.includes(week)) weeks.push(week);
  weeks.sort();

  const chosen = start ? rule : null;
  const ready =
    title !== '' &&
    (single ||
      !chosen ||
      (chosen.days?.length !== 0 && (!until || !start || until >= start)));

  const choose = (next: Kind) => {
    setKind(next);
    if (next === 'day' && !task.date)
      patch({ date: week > today ? week : today });
    // A whole week repeats by weeks only.
    if (next === 'week') {
      patch({ week });
      if (rule) setRule({ unit: 'week', every: rule.every });
    }
  };
  const changeDate = (date: string | null) => {
    patch({ date });
    // A task repeated on its own weekday moves to the new one.
    if (
      date &&
      task.date &&
      rule?.days?.length === 1 &&
      rule.days[0] === weekdayOf(task.date)
    )
      setRule({ ...rule, days: [weekdayOf(date)] });
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!ready) return;
    const date = kind === 'day' ? task.date : null;
    const saved: Task = {
      ...task,
      title,
      id: task.id ?? uid(),
      date,
      week: kind === 'week' ? week : undefined,
      time: date && task.time,
      main: Boolean(date && task.main),
    };
    const id = uid();
    changePlanner((p) =>
      !single && (repeat || chosen)
        ? repeatTask(p, saved, chosen, until, id)
        : saveTask(p, saved),
    );
    close();
  };
  const remove = (id: string) => {
    if (repeat && !alone)
      changeWithUndo(
        (p) => endRepeat(p, id),
        `Дело «${draft.title}» больше не повторяется`,
      );
    else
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
      {task.goal && <p className="muted">Закроет шаг цели.</p>}
      {repeat && (
        <fieldset>
          <legend>Повторяется {ruleLabel(repeat.rule)}. Что изменить?</legend>
          <div className="segment">
            <button
              type="button"
              aria-pressed={alone}
              onClick={() => setAlone(true)}
            >
              Только это
            </button>
            <button
              type="button"
              aria-pressed={!alone}
              onClick={() => setAlone(false)}
            >
              Это и следующие
            </button>
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend>Когда сделать</legend>
        <div className="segment">
          {KIND_IDS.map((id) => (
            <button
              type="button"
              key={id}
              aria-pressed={kind === id}
              onClick={() => choose(id)}
            >
              {KINDS[id]}
            </button>
          ))}
        </div>
      </fieldset>
      {kind === 'week' && (
        <label>
          Какая неделя
          <select
            value={week}
            onChange={(event) => patch({ week: event.target.value })}
          >
            {weeks.map((monday) => (
              <option key={monday} value={monday}>
                {monday === mondayOf(today) && 'Эта: '}
                {weekLabel(monday)}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'day' && (
        <>
          <div className="form-pair">
            <label>
              День
              <input
                type="date"
                value={task.date ?? ''}
                onChange={(event) => changeDate(event.target.value || null)}
              />
            </label>
            <label>
              Время
              <input
                type="time"
                disabled={!task.date}
                value={task.time ?? ''}
                onChange={(event) =>
                  patch({ time: event.target.value || null })
                }
              />
            </label>
          </div>
          <label>
            Сколько займёт
            <select
              disabled={!task.time}
              value={minutes}
              onChange={(event) =>
                patch({ minutes: Number(event.target.value) })
              }
            >
              {lengths.map((length) => (
                <option key={length} value={length}>
                  {lengthLabel(length)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {start && !single && (
        <RepeatFields
          rule={rule}
          until={until}
          start={start}
          weekly={kind === 'week'}
          onRule={setRule}
          onUntil={setUntil}
        />
      )}
      <div className="form-pair">
        <label>
          Срок, если есть
          <input
            type="date"
            value={task.due?.date ?? ''}
            onChange={({ target: { value } }) =>
              patch({
                due: value
                  ? { date: value, time: task.due?.time ?? null }
                  : undefined,
              })
            }
          />
        </label>
        <label>
          До какого часа
          <input
            type="time"
            disabled={!task.due}
            value={task.due?.time ?? ''}
            onChange={(event) =>
              task.due &&
              patch({
                due: { ...task.due, time: event.target.value || null },
              })
            }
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
      {projects.length > 0 && (
        <label>
          Проект
          <select
            value={task.project ?? ''}
            onChange={(event) =>
              patch({ project: event.target.value || undefined })
            }
          >
            <option value="">Без проекта</option>
            {projects.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'day' && (
        <label className="form-check">
          <input
            type="checkbox"
            checked={task.main ?? false}
            disabled={!task.date}
            onChange={(event) => patch({ main: event.target.checked })}
          />
          Главное дело этого дня
        </label>
      )}
      {draft.id && extra?.({ ...draft, id: draft.id })}
      <div className="form-actions">
        <button type="submit" className="btn" disabled={!ready}>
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

// One dialog for the whole app: opened with editTask() and newTask().
export function TaskEditor({ extra }: Props) {
  const draft = useStoredValue(editedTask);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Дело' : 'Новое дело'} onClose={close}>
      <TaskForm draft={draft} extra={extra} />
    </Dialog>
  );
}
