import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import {
  DirectionPicker,
  eventDay,
  findTask,
  lengthLabel,
  minutesOf,
  projectChoices,
  ProjectSelect,
  ruleLabel,
  usePlanner,
  type EventKind,
  type Task,
} from '@/entities/planner/index.ts';
import {
  addDays,
  isNight,
  useStoredValue,
  useToday,
} from '@/shared/lib/index.ts';
import {
  Check,
  Dialog,
  FormActions,
  Icon,
  Segment,
} from '@/shared/ui/index.ts';
import {
  askToMove,
  editedEvent,
  editedTask,
  LENGTHS,
  newEvent,
  newTask,
  type Common,
  type TaskRequest,
} from '../model.ts';
import DeadlineFields from './DeadlineFields.tsx';
import EventFields from './EventFields.tsx';
import RepeatFields from './RepeatFields.tsx';
import TrainingField from './TrainingField.tsx';
import { TitleField } from './TitleField.tsx';
import { useTaskForm } from './useTaskForm.ts';
import WhenFields from './WhenFields.tsx';

const close = () => {
  editedTask.set(null);
  editedEvent.set(null);
};

const KINDS = [
  ['task', 'Task'],
  ['event', 'Event'],
  ['block', 'Block'],
  ['reminder', 'Reminder'],
] as const;
const TITLES: Record<'task' | EventKind, [saved: string, fresh: string]> = {
  task: ['Task', 'New task'],
  event: ['Event', 'New event'],
  block: ['Time block', 'New time block'],
  reminder: ['Reminder', 'New reminder'],
};

const SCOPES = [
  ['one', 'Only this one'],
  ['later', 'This and later'],
] as const;

interface Props {
  extra?: (task: Task) => ReactNode; // shown for a saved task
}

interface FieldsProps extends Props {
  draft: TaskRequest;
  onValue: (value: Common) => void;
}

function TaskFields({ draft, extra, onValue }: FieldsProps) {
  const today = useToday();
  const planner = usePlanner(today);
  const form = useTaskForm(draft, planner, today, close);
  const { task, patch, kind, repeat, start, board } = form;
  const { minutes } = task;
  // What is typed here would be lost, so the way out is there only before that.
  const stored = draft.id ? findTask(planner, draft.id) : undefined;
  const projects = projectChoices(planner, task.project);
  useEffect(() => {
    const { title, dir, project, date, time, night } = task;
    // An event has its real date, a task of the night has the day of its plan.
    const day = date ?? today;
    onValue({
      title,
      dir,
      project,
      date: night && time ? addDays(day, 1) : day,
      time: time ?? '',
    });
  }, [task, today, onValue]);
  // A length set by dragging may not be in the list.
  const lengths =
    !minutes || LENGTHS.includes(minutes)
      ? LENGTHS
      : [...LENGTHS, minutes].sort((a, b) => a - b);

  return (
    <form onSubmit={form.submit}>
      {form.goesTo && <p className="muted">Board · {form.goesTo}</p>}
      <TitleField
        label="What to do"
        value={task.title}
        isNew={!draft.id}
        error="Write what to do, then it can be saved."
        onChange={(title) => patch({ title })}
      />
      {task.step && <p className="muted">Completes a skill step.</p>}
      {task.goal && <p className="muted">Completes a goal step.</p>}
      {task.prepares && <p className="muted">Gets ready for a milestone.</p>}
      {repeat && (
        <fieldset>
          <legend>Repeats {ruleLabel(repeat.rule)}. What to change?</legend>
          <Segment
            options={SCOPES}
            value={form.scope}
            onChange={form.setScope}
          />
        </fieldset>
      )}
      <WhenFields form={form} today={today} />
      {stored && !stored.done && form.canLookForTime && (
        <button
          type="button"
          className="add"
          onClick={() => {
            close();
            askToMove({ id: stored.id });
          }}
        >
          <Icon name="calendar-clock" />
          Find another time
        </button>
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
      {start && (
        <RepeatFields
          rule={form.rule}
          until={form.until}
          start={start}
          weekly={kind === 'week'}
          onRule={form.setRule}
          onUntil={form.setUntil}
        />
      )}
      <DeadlineFields due={task.due} onChange={(due) => patch({ due })} />
      <DirectionPicker value={task.dir} onChange={(dir) => patch({ dir })} />
      {task.dir === 'gym' && (
        <TrainingField
          planner={planner}
          title={task.title}
          training={task.training}
          onChange={patch}
        />
      )}
      {projects.length > 0 && (
        <label>
          Project
          <ProjectSelect
            projects={projects}
            value={task.project}
            onChange={(project) => patch({ project: project ?? undefined })}
          />
        </label>
      )}
      {board && (
        <label>
          Column on the board
          <select
            value={board.column ?? ''}
            onChange={(event) => form.setColumn(event.target.value)}
          >
            {board.columns.map(({ id, name, stage }) => (
              <option key={id} value={id}>
                {stage === 'done' && !task.done
                  ? `${name}, completes the task`
                  : name}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'day' && (
        <Check
          checked={task.main ?? false}
          disabled={!task.date}
          onChange={(on) => patch({ main: on })}
        >
          Main task of the day
        </Check>
      )}
      {draft.id && extra?.({ ...draft, id: draft.id })}
      <FormActions ready={form.ready} onCancel={close} onRemove={form.remove} />
    </form>
  );
}

// What is not added yet can still turn from a task into an event and back.
export default function TaskDialog({ extra }: Props) {
  const task = useStoredValue(editedTask);
  const event = useStoredValue(editedEvent);
  const common = useRef<Common>(null);
  const keep = useCallback((value: Common) => {
    common.current = value;
  }, []);
  const draft = event ?? task;
  if (!draft) return null;
  const kind = event?.kind ?? 'task';
  // A task that closes a step or gets ready for a milestone stays a task, and so does
  // one that somebody waits for.
  const isFree =
    !draft.id &&
    !task?.step &&
    !task?.goal &&
    !task?.prepares &&
    !task?.onSaved;

  const turnInto = (next: typeof kind) => {
    if (next === kind || !common.current) return;
    const { time, ...rest } = common.current;
    if (next === 'task') {
      editedEvent.set(null);
      newTask(rest.date, {
        ...rest,
        date: eventDay({ date: rest.date, time }),
        time: time || null,
        night: isNight(time) || undefined,
      });
    } else {
      newEvent(next, { ...rest, time });
      editedTask.set(null);
    }
  };

  return (
    <Dialog title={TITLES[kind][draft.id ? 0 : 1]} onClose={close}>
      {isFree && (
        <Segment
          label="What to add"
          options={KINDS}
          value={kind}
          onChange={turnInto}
        />
      )}
      {event ? (
        <EventFields
          key={event.kind}
          draft={event}
          onValue={keep}
          onClose={close}
        />
      ) : (
        task && <TaskFields draft={task} extra={extra} onValue={keep} />
      )}
    </Dialog>
  );
}
