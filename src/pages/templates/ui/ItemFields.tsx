import {
  DirectionPicker,
  EVENT_KINDS,
  projectChoices,
  ProjectSelect,
  type Planner,
  type TemplateItem,
  type TemplateWhen,
} from '@/entities/planner/index.ts';
import { MinutesField } from '@/features/start-day/index.ts';
import { Segment } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  item: TemplateItem;
  onChange: (next: Partial<TemplateItem>) => void;
}

const KINDS = [
  ['task', 'Task'],
  ['event', EVENT_KINDS.event],
  ['block', EVENT_KINDS.block],
  ['reminder', EVENT_KINDS.reminder],
] as const;

const WHEN = [
  ['clock', 'At an hour'],
  ['start', 'From the start'],
  ['previous', 'After the last'],
  ['free', 'Any time'],
] as const;

const whenOf = (
  kind: TemplateWhen['kind'],
  old: TemplateWhen,
): TemplateWhen => {
  const after = 'after' in old ? old.after : 0;
  if (kind === 'clock') return { kind, time: '09:00' };
  return kind === 'free' ? { kind } : { kind, after };
};

export default function ItemFields({ planner, item, onChange }: Props) {
  const { kind, when, minutes } = item;
  const projects = projectChoices(planner, item.project);
  const series = planner.repeats.find(({ id }) => id === item.repeat);
  if (item.repeat)
    return (
      <div className="item-fields">
        <p className="muted">
          It comes from the repeating task “{series?.task.title ?? item.title}”.
          The template adds no second one and only counts its hour.
        </p>
        <button
          type="button"
          className="btn soft"
          onClick={() => onChange({ repeat: undefined })}
        >
          Make an item of its own
        </button>
      </div>
    );
  return (
    <div className="item-fields">
      <label>
        What it is
        <input
          autoFocus={item.title === ''}
          value={item.title}
          onChange={(event) => onChange({ title: event.target.value })}
        />
      </label>
      <Segment
        label="Kind"
        options={KINDS}
        value={kind}
        onChange={(next) =>
          onChange({
            kind: next,
            minutes: next === 'reminder' ? 0 : minutes || 60,
            ...(next !== 'task' && { main: undefined }),
            ...(next === 'reminder' && { split: undefined }),
          })
        }
      />
      <Segment
        label="When"
        options={WHEN}
        value={when.kind}
        onChange={(next) => onChange({ when: whenOf(next, when) })}
      />
      <div className="form-pair">
        {when.kind === 'clock' && (
          <label>
            Hour
            <input
              type="time"
              required
              value={when.time}
              onChange={({ target: { value } }) =>
                value && onChange({ when: { kind: 'clock', time: value } })
              }
            />
          </label>
        )}
        {(when.kind === 'start' || when.kind === 'previous') && (
          <MinutesField
            key={when.kind}
            label={
              when.kind === 'start'
                ? 'Minutes after the start'
                : 'Minutes after the one before'
            }
            min={0}
            value={when.after}
            onChange={(after) => onChange({ when: { kind: when.kind, after } })}
          />
        )}
        {kind !== 'reminder' && (
          <MinutesField
            label="How long, minutes"
            value={minutes}
            onChange={(next) => onChange({ minutes: next })}
          />
        )}
      </div>
      <label className="form-check">
        <input
          type="checkbox"
          checked={item.optional ?? false}
          onChange={(event) =>
            onChange({ optional: event.target.checked || undefined })
          }
        />
        Only if there is time
      </label>
      {kind !== 'reminder' && (
        <label className="form-check">
          <input
            type="checkbox"
            checked={item.split ?? false}
            onChange={(event) =>
              onChange({ split: event.target.checked || undefined })
            }
          />
          May be done in parts, around what is in the way
        </label>
      )}
      {kind === 'task' && (
        <label className="form-check">
          <input
            type="checkbox"
            checked={item.main ?? false}
            onChange={(event) =>
              onChange({ main: event.target.checked || undefined })
            }
          />
          Main task of the day, if there is none yet
        </label>
      )}
      <details open={Boolean(item.from ?? item.to ?? item.pause)}>
        <summary>Allowed hours and a pause</summary>
        <div className="form-pair">
          <label>
            Not before
            <input
              type="time"
              value={item.from ?? ''}
              onChange={(event) =>
                onChange({ from: event.target.value || undefined })
              }
            />
          </label>
          <label>
            Over by
            <input
              type="time"
              value={item.to ?? ''}
              onChange={(event) =>
                onChange({ to: event.target.value || undefined })
              }
            />
          </label>
          <MinutesField
            label="Pause before it, minutes"
            min={0}
            value={item.pause ?? 0}
            onChange={(pause) => onChange({ pause: pause || undefined })}
          />
        </div>
      </details>
      <DirectionPicker value={item.dir} onChange={(dir) => onChange({ dir })} />
      {projects.length > 0 && (
        <label>
          Project
          <ProjectSelect
            projects={projects}
            value={item.project}
            onChange={(project) => onChange({ project: project ?? undefined })}
          />
        </label>
      )}
    </div>
  );
}
