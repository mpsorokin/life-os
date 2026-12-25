import {
  dayTemplates,
  removeTemplate,
  saveTemplate,
  useEditor,
  usePlanner,
  type Draft,
  type WeekTemplate,
} from '@/entities/planner/index.ts';
import { uid, WEEKDAY_LABELS } from '@/shared/lib/index.ts';
import { Dialog, FormActions, Icon } from '@/shared/ui/index.ts';

interface Props {
  template: WeekTemplate | null;
  today: string;
  onClose: () => void;
}

const WORKING_DAYS = 5;
const EMPTY: Draft<WeekTemplate> = {
  kind: 'week',
  name: '',
  days: WEEKDAY_LABELS.map(() => null),
  results: [],
};

// A template for each day of a week, and results without a day
export default function WeekEditor({ template, today, onClose }: Props) {
  const planner = usePlanner(today);
  const { value, patch, ready, submit, remove } = useEditor<
    Draft<WeekTemplate>
  >(template ?? EMPTY, {
    isReady: ({ name, days, results }) =>
      name.trim() !== '' &&
      (days.some(Boolean) || results.some(({ title }) => title.trim() !== '')),
    save: (draft, id) => (p) =>
      saveTemplate(p, {
        ...draft,
        id,
        name: draft.name.trim(),
        results: draft.results
          .map((result) => ({ ...result, title: result.title.trim() }))
          .filter(({ title }) => title !== ''),
      }),
    remove: (id) => (p) => removeTemplate(p, id),
    removed: `Template “${template?.name ?? ''}” deleted`,
    onClose,
  });
  const { days, results } = value;
  const choices = dayTemplates(planner).filter(
    ({ id, archived }) => !archived || days.includes(id),
  );
  const [first] = days;

  return (
    <Dialog
      title={template ? 'Template of a week' : 'New template of a week'}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <label>
          Name
          <input
            data-autofocus={template ? undefined : ''}
            value={value.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <div className="week-days">
          {WEEKDAY_LABELS.map((name, i) => (
            <label key={name}>
              {name}
              <select
                value={days[i] ?? ''}
                onChange={(event) =>
                  patch({
                    days: days.map((id, at) =>
                      at === i ? event.target.value || null : id,
                    ),
                  })
                }
              >
                <option value="">Nothing</option>
                {choices.map(({ id, name: title }) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {first && (
          <button
            type="button"
            className="btn soft"
            onClick={() =>
              patch({
                days: days.map((id, i) => (i < WORKING_DAYS ? first : id)),
              })
            }
          >
            Monday’s for all working days
          </button>
        )}
        <fieldset>
          <legend>Results of the week, without a day</legend>
          <ul className="week-results">
            {results.map(({ id, title }, i) => (
              <li key={id}>
                <input
                  autoFocus={title === ''}
                  aria-label={`Result ${i + 1}`}
                  value={title}
                  onChange={(event) =>
                    patch({
                      results: results.map((result) =>
                        result.id === id
                          ? { id, title: event.target.value }
                          : result,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove: ${title || `result ${i + 1}`}`}
                  onClick={() =>
                    patch({ results: results.filter((r) => r.id !== id) })
                  }
                >
                  <Icon name="x" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="add"
            onClick={() =>
              patch({ results: [...results, { id: uid(), title: '' }] })
            }
          >
            <Icon name="plus" />
            Add a result
          </button>
        </fieldset>
        <FormActions ready={ready} onRemove={remove} />
      </form>
    </Dialog>
  );
}
