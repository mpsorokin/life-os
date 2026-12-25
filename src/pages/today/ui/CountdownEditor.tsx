import { useState, type SubmitEvent } from 'react';
import {
  activeProjects,
  changePlanner,
  changeWithUndo,
  removeCountdown,
  saveCountdown,
  usePlanner,
  type Countdown,
} from '@/entities/planner/index.ts';
import {
  isDay,
  toDay,
  uid,
  useNow,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { Dialog, FormActions, WeekdayPicker } from '@/shared/ui/index.ts';
import {
  editedCountdown,
  type CountdownDraft,
} from '../model/editedCountdown.ts';

const close = () => editedCountdown.set(null);

function CountdownForm({ draft }: { draft: CountdownDraft }) {
  const [event, setEvent] = useState(draft);
  const patch = (change: Partial<CountdownDraft>) =>
    setEvent({ ...event, ...change });
  const planner = usePlanner(toDay(useNow()));
  const title = event.title.trim();
  const ready =
    title !== '' && isDay(event.date) && (!event.link || event.days.length > 0);

  const groups: [
    name: string,
    kind: NonNullable<Countdown['link']>['kind'],
    items: { id: string; name: string }[],
  ][] = [
    [
      'Goals',
      'goal',
      planner.goals.map((goal) => ({
        id: goal.id,
        name: `${goal.title}, ${goal.year}`,
      })),
    ],
    ['Roadmaps', 'tree', planner.trees],
    [
      'Projects',
      'project',
      planner.projects.filter(
        (project) =>
          activeProjects(planner).includes(project) ||
          project.id === event.link?.id,
      ),
    ],
  ];
  const choose = (value: string) => {
    const [kind, ...rest] = value.split('/');
    const group = groups.find((other) => other[1] === kind);
    patch({ link: group && { kind: group[1], id: rest.join('/') } });
  };

  const submit = (submitted: SubmitEvent) => {
    submitted.preventDefault();
    if (!ready) return;
    const saved = { ...event, title, id: event.id ?? uid() };
    changePlanner((p) => saveCountdown(p, saved));
    close();
  };
  const { id } = draft;
  const remove = id
    ? () => {
        changeWithUndo(
          (p) => removeCountdown(p, id),
          `Countdown “${draft.title}” deleted`,
        );
        close();
      }
    : undefined;

  return (
    <form onSubmit={submit}>
      <label>
        What it is
        <input
          data-autofocus={id ? undefined : ''}
          placeholder="A trip, an exam, a release"
          value={event.title}
          onChange={({ target }) => patch({ title: target.value })}
        />
      </label>
      <div className="form-pair">
        <label>
          Date
          <input
            type="date"
            value={event.date}
            onChange={({ target }) => patch({ date: target.value })}
          />
        </label>
        <label>
          Time, if any
          <input
            type="time"
            value={event.time ?? ''}
            onChange={({ target }) => patch({ time: target.value || null })}
          />
        </label>
      </div>
      <label>
        What to be ready with
        <select
          value={event.link ? `${event.link.kind}/${event.link.id}` : ''}
          onChange={({ target }) => choose(target.value)}
        >
          <option value="">Nothing, only count the days</option>
          {groups
            .filter(([, , items]) => items.length > 0)
            .map(([name, kind, items]) => (
              <optgroup key={kind} label={name}>
                {items.map((item) => (
                  <option key={item.id} value={`${kind}/${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
        </select>
      </label>
      {event.link && (
        <fieldset>
          <legend>Days to prepare on</legend>
          <WeekdayPicker
            label="Days to prepare on"
            days={event.days}
            onChange={(days) => patch({ days })}
          />
        </fieldset>
      )}
      <label className="form-check">
        <input
          type="checkbox"
          checked={event.pinned ?? false}
          disabled={event.done}
          onChange={({ target }) => patch({ pinned: target.checked })}
        />
        Pin to Today in place of the nearest one
      </label>
      {id && (
        <label className="form-check">
          <input
            type="checkbox"
            checked={event.done ?? false}
            onChange={({ target }) =>
              patch({
                done: target.checked,
                ...(target.checked && { pinned: false }),
              })
            }
          />
          Completed
        </label>
      )}
      <FormActions ready={ready} onRemove={remove} />
    </form>
  );
}

// One dialog for Today and its editor
export default function CountdownEditor() {
  const draft = useStoredValue(editedCountdown);
  if (!draft) return null;
  return (
    <Dialog title={draft.id ? 'Countdown' : 'New countdown'} onClose={close}>
      <CountdownForm draft={draft} />
    </Dialog>
  );
}
