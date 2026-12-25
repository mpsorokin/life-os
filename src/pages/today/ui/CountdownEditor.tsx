import {
  projectChoices,
  removeCountdown,
  saveCountdown,
  useEditor,
  usePlanner,
  type Countdown,
} from '@/entities/planner/index.ts';
import { isDay, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { Dialog, FormActions, WeekdayPicker } from '@/shared/ui/index.ts';
import {
  editedCountdown,
  type CountdownDraft,
} from '../model/editedCountdown.ts';

const close = () => editedCountdown.set(null);

function CountdownForm({ draft }: { draft: CountdownDraft }) {
  const planner = usePlanner(useToday());
  const editor = useEditor(draft, {
    isReady: ({ title, date, link, days }) =>
      title.trim() !== '' && isDay(date) && (!link || days.length > 0),
    save: (value, id) => (p) =>
      saveCountdown(p, { ...value, id, title: value.title.trim() }),
    remove: (id) => (p) => removeCountdown(p, id),
    removed: `Countdown “${draft.title}” deleted`,
    onClose: close,
  });
  const { value: event, patch } = editor;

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
    ['Projects', 'project', projectChoices(planner, event.link?.id)],
  ];
  const choose = (value: string) => {
    const [kind, ...rest] = value.split('/');
    const group = groups.find((other) => other[1] === kind);
    patch({ link: group && { kind: group[1], id: rest.join('/') } });
  };

  return (
    <form onSubmit={editor.submit}>
      <label>
        What it is
        <input
          data-autofocus={draft.id ? undefined : ''}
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
      {draft.id && (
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
      <FormActions ready={editor.ready} onRemove={editor.remove} />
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
