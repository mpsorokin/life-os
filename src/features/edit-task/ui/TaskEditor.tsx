import type { ReactNode } from 'react';
import {
  DirectionPicker,
  lengthLabel,
  minutesOf,
  projectChoices,
  ProjectSelect,
  ruleLabel,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { useStoredValue, useToday } from '@/shared/lib/index.ts';
import { Dialog, FormActions, Segment } from '@/shared/ui/index.ts';
import { editedTask, type TaskDraft } from '../model.ts';
import DeadlineFields from './DeadlineFields.tsx';
import RepeatFields from './RepeatFields.tsx';
import { useTaskForm } from './useTaskForm.ts';
import WhenFields from './WhenFields.tsx';

const close = () => editedTask.set(null);

const LENGTHS = [15, 30, 45, 60, 75, 90, 120, 180, 240];

const SCOPES = [
  ['one', 'Only this one'],
  ['later', 'This and later'],
] as const;

interface Props {
  extra?: (task: Task) => ReactNode; // shown for a saved task
}

function TaskFields({ draft, extra }: Props & { draft: TaskDraft }) {
  const today = useToday();
  const planner = usePlanner(today);
  const form = useTaskForm(draft, planner, today, close);
  const { task, patch, kind, repeat, start } = form;
  const { minutes } = task;
  const projects = projectChoices(planner, task.project);
  // A length set by dragging may not be in the list.
  const lengths =
    !minutes || LENGTHS.includes(minutes)
      ? LENGTHS
      : [...LENGTHS, minutes].sort((a, b) => a - b);

  return (
    <form onSubmit={form.submit}>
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
      <FormActions ready={form.ready} onRemove={form.remove} />
    </form>
  );
}

// One dialog for the whole app: opened with editTask() and newTask().
export function TaskEditor({ extra }: Props) {
  const draft = useStoredValue(editedTask);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Task' : 'New task'} onClose={close}>
      <TaskFields draft={draft} extra={extra} />
    </Dialog>
  );
}
