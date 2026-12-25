import { useState, type ReactNode, type SubmitEvent } from 'react';
import {
  activeProjects,
  changePlanner,
  changeWithUndo,
  DirectionPicker,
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
import { Dialog, FormActions, Segment } from '@/shared/ui/index.ts';
import { editedTask, newTaskLength, type TaskDraft } from '../model.ts';
import RepeatFields from './RepeatFields.tsx';

const close = () => editedTask.set(null);

const LENGTHS = [15, 30, 45, 60, 75, 90, 120, 180, 240];

const KINDS = [
  ['day', 'Day'],
  ['week', 'Week'],
  ['inbox', 'Inbox'],
  ['someday', 'Someday'],
] as const;
type Kind = (typeof KINDS)[number][0];

const SCOPES = [
  ['one', 'Only this one'],
  ['later', 'This and later'],
] as const;

interface Props {
  extra?: (task: Task) => ReactNode; // shown for a saved task
}

function TaskForm({ draft, extra }: Props & { draft: TaskDraft }) {
  const [task, setTask] = useState(draft);
  // Kept apart from the date: the field is empty while a date is being typed.
  const [kind, setKind] = useState<Kind>(
    draft.date
      ? 'day'
      : draft.week
        ? 'week'
        : draft.someday
          ? 'someday'
          : 'inbox',
  );
  const patch = (change: Partial<TaskDraft>) => setTask({ ...task, ...change });
  const title = task.title.trim();
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const repeat = repeatOf(planner, draft.id);
  const [rule, setRule] = useState(repeat?.rule ?? null);
  const [until, setUntil] = useState(repeat?.until ?? null);
  // An occurrence is changed alone or together with all later ones.
  const [scope, setScope] = useState<'one' | 'later'>('one');
  const single = repeat !== undefined && scope === 'one';
  const week = task.week ?? mondayOf(task.date ?? today);
  const start = kind === 'day' ? task.date : kind === 'week' ? week : null;
  const projects = planner.projects.filter(
    (project) =>
      activeProjects(planner).includes(project) || project.id === task.project,
  );
  const { minutes } = task;
  // A length set by dragging may not be in the list.
  const lengths =
    !minutes || LENGTHS.includes(minutes)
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
      someday: kind === 'someday' ? true : undefined,
      time: date && task.time,
      created: task.id ? task.created : today,
      main: Boolean(date && task.main),
    };
    const repeatId = uid();
    changePlanner((p) =>
      !single && (repeat || chosen)
        ? repeatTask(p, saved, chosen, until, repeatId)
        : saveTask(p, saved),
    );
    close();
  };
  const { id } = draft;
  const remove = id
    ? () => {
        if (repeat && !single)
          changeWithUndo(
            (p) => endRepeat(p, id),
            `“${draft.title}” no longer repeats`,
          );
        else
          changeWithUndo(
            (p) => removeTask(p, id),
            `Task “${draft.title}” deleted`,
          );
        close();
      }
    : undefined;

  return (
    <form onSubmit={submit}>
      <label>
        What to do
        <input
          data-autofocus={draft.id ? undefined : ''}
          value={task.title}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </label>
      {task.step && <p className="muted">Completes a skill step.</p>}
      {task.goal && <p className="muted">Completes a goal step.</p>}
      {repeat && (
        <fieldset>
          <legend>Repeats {ruleLabel(repeat.rule)}. What to change?</legend>
          <Segment options={SCOPES} value={scope} onChange={setScope} />
        </fieldset>
      )}
      <fieldset>
        <legend>When</legend>
        <Segment options={KINDS} value={kind} onChange={choose} />
      </fieldset>
      {kind === 'week' && (
        <label>
          Which week
          <select
            value={week}
            onChange={(event) => patch({ week: event.target.value })}
          >
            {weeks.map((monday) => (
              <option key={monday} value={monday}>
                {monday === mondayOf(today) && 'This one: '}
                {weekLabel(monday)}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'day' && (
        <div className="form-pair">
          <label>
            Day
            <input
              type="date"
              value={task.date ?? ''}
              onChange={(event) => changeDate(event.target.value || null)}
            />
          </label>
          <label>
            Time
            <input
              type="time"
              disabled={!task.date}
              value={task.time ?? ''}
              onChange={(event) => {
                const time = event.target.value || null;
                patch({
                  time,
                  ...(!task.time && !minutes && newTaskLength(time)),
                });
              }}
            />
          </label>
        </div>
      )}
      <label>
        How long it takes
        <select
          value={minutes ?? ''}
          onChange={({ target: { value } }) =>
            patch({ minutes: value ? Number(value) : undefined })
          }
        >
          <option value="">
            {`Not estimated, ${lengthLabel(minutesOf({}))} in the plan`}
          </option>
          {lengths.map((length) => (
            <option key={length} value={length}>
              {lengthLabel(length)}
            </option>
          ))}
        </select>
      </label>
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
          Deadline, if any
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
          By what time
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
      <DirectionPicker value={task.dir} onChange={(dir) => patch({ dir })} />
      {projects.length > 0 && (
        <label>
          Project
          <select
            value={task.project ?? ''}
            onChange={(event) =>
              patch({ project: event.target.value || undefined })
            }
          >
            <option value="">No project</option>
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
          Main task of the day
        </label>
      )}
      {draft.id && extra?.({ ...draft, id: draft.id })}
      <FormActions ready={ready} onRemove={remove} />
    </form>
  );
}

// One dialog for the whole app: opened with editTask() and newTask().
export function TaskEditor({ extra }: Props) {
  const draft = useStoredValue(editedTask);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Task' : 'New task'} onClose={close}>
      <TaskForm draft={draft} extra={extra} />
    </Dialog>
  );
}
