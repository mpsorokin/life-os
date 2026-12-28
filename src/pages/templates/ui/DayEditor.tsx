import { useState } from 'react';
import { calendarStore } from '@/entities/account/index.ts';
import {
  draftDay,
  lengthLabel,
  removeTemplate,
  saveTemplate,
  templateMinutes,
  templateProblems,
  useEditor,
  usePlanner,
  whenOfItem,
  type DayTemplate,
  type Draft,
  type Origin,
  type TemplateItem,
} from '@/entities/planner/index.ts';
import { DraftList, hoursOn } from '@/features/start-day/index.ts';
import { addDays, isDay, uid, useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, FormActions, Icon } from '@/shared/ui/index.ts';
import ItemFields from './ItemFields.tsx';

interface Props {
  template: DayTemplate | null;
  today: string;
  onClose: () => void;
}

const EMPTY: Draft<DayTemplate> = { kind: 'day', name: '', items: [] };

const isMadeFrom = (
  origin: Origin | undefined,
  template: DayTemplate | null,
  day: string,
) => origin?.template === template?.id && origin?.day === day;

// The items of a day, each folded to one line, with what contradicts and how it all
// would look on a real day
export default function DayEditor({ template, today, onClose }: Props) {
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const [open, setOpen] = useState<string | null>(null);
  const [day, setDay] = useState(() => addDays(today, 1));
  const [now] = useState(() => Date.now());
  const { value, patch, ready, submit, remove } = useEditor<Draft<DayTemplate>>(
    template ?? EMPTY,
    {
      isReady: ({ name, items }) =>
        name.trim() !== '' &&
        items.length > 0 &&
        items.every(({ title }) => title.trim() !== ''),
      save: (draft, id) => (p) =>
        saveTemplate(p, {
          ...draft,
          id,
          name: draft.name.trim(),
          items: draft.items.map((item) => ({
            ...item,
            title: item.title.trim(),
          })),
        }),
      remove: (id) => (p) => removeTemplate(p, id),
      removed: `Template “${template?.name ?? ''}” deleted`,
      onClose,
    },
  );
  const { items } = value;
  const problems = templateProblems(planner, value);

  const setItems = (next: TemplateItem[]) => patch({ items: next });
  const change = (id: string, next: Partial<TemplateItem>) =>
    setItems(
      items.map((item) => (item.id === id ? { ...item, ...next } : item)),
    );
  const move = (at: number, to: number) => {
    const next = [...items];
    const [item] = next.splice(at, 1);
    if (item) next.splice(to, 0, item);
    setItems(next);
  };
  const add = () => {
    const id = uid();
    setItems([
      ...items,
      {
        ...{ id, kind: 'task', title: '', minutes: 60, dir: 'life' },
        when: { kind: 'previous', after: 0 },
      },
    ]);
    setOpen(id);
  };

  // As if nothing was made from it yet: that would stand in its own way.
  const isOwn = ({ origin }: { origin?: Origin }) =>
    isMadeFrom(origin, template, day);
  const bare = template
    ? {
        ...planner,
        tasks: planner.tasks.filter((task) => !isOwn(task)),
        events: planner.events.filter((event) => !isOwn(event)),
      }
    : planner;
  const plan = isDay(day)
    ? { day, ...hoursOn(calendar, day, today, now), edits: {} }
    : null;
  const draft =
    plan && draftDay(bare, { ...value, id: 'example' }, plan, calendar, now);

  return (
    <Dialog
      title={template ? 'Template of a day' : 'New template of a day'}
      onClose={onClose}
    >
      <form className="template-form" onSubmit={submit}>
        <label>
          Name
          <input
            data-autofocus={template ? undefined : ''}
            value={value.name}
            onChange={(event) => patch({ name: event.target.value })}
          />
        </label>
        <ul className="item-list">
          {items.map((item, at) => {
            const { id } = item;
            const name = item.title || `item ${at + 1}`;
            const wrong = problems.get(id) ?? [];
            const isOpen = open === id;
            return (
              <li key={id}>
                <div className="item-top">
                  <button
                    type="button"
                    className="item-title"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : id)}
                  >
                    <b>{item.title || 'No name yet'}</b>
                    <small>
                      {[
                        whenOfItem(item),
                        item.minutes > 0 && lengthLabel(item.minutes),
                        item.optional && 'if there is time',
                        item.split && 'in parts',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </small>
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move up: ${name}`}
                    disabled={at === 0}
                    onClick={() => move(at, at - 1)}
                  >
                    <Icon name="chevron-up" />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move down: ${name}`}
                    disabled={at === items.length - 1}
                    onClick={() => move(at, at + 1)}
                  >
                    <Icon name="chevron-down" />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove: ${name}`}
                    onClick={() =>
                      setItems(items.filter((other) => other.id !== id))
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
                {wrong.map((text) => (
                  <p key={text} className="item-wrong">
                    <Icon name="triangle-alert" />
                    {text}
                  </p>
                ))}
                {isOpen && (
                  <ItemFields
                    planner={planner}
                    item={item}
                    onChange={(next) => change(id, next)}
                  />
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className="add" onClick={add}>
          <Icon name="plus" />
          Add an item
        </button>
        {items.length > 0 && (
          <section className="template-example" aria-label="Example">
            <div className="card-top">
              <h3>How it looks on a day</h3>
              <input
                type="date"
                aria-label="Day of the example"
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            </div>
            {plan && draft && (
              <>
                <DraftList
                  planner={planner}
                  day={day}
                  start={plan.start}
                  draft={draft}
                />
                {draft.missing > 0 && (
                  <p className="item-wrong">
                    <Icon name="triangle-alert" />
                    {lengthLabel(draft.missing)} would not fit into this day.
                  </p>
                )}
              </>
            )}
          </section>
        )}
        <p className="muted">
          {items.length > 0 &&
            `All of it takes ${lengthLabel(templateMinutes({ ...value, id: '' }))}. `}
          Changes work from the next use on.
        </p>
        <FormActions ready={ready} onRemove={remove} />
      </form>
    </Dialog>
  );
}
