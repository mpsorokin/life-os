import type {
  DayDraft,
  DayTemplate,
  ItemEdit,
} from '@/entities/planner/index.ts';

interface Props {
  template: DayTemplate;
  draft: DayDraft | null;
  edits: Record<string, ItemEdit>;
  onEdit: (item: string, edit: ItemEdit | null) => void;
}

// What the template has only for a day with time to spare
export default function Optional(props: Props) {
  const { template, draft, edits, onEdit } = props;
  const items = template.items.filter((item) => {
    const state = draft?.rows.find((row) => row.item.id === item.id)?.state;
    return item.optional && (state === 'placed' || state === 'off');
  });
  if (items.length === 0) return null;
  return (
    <fieldset className="start-optional">
      <legend>If there is time</legend>
      {items.map(({ id, title }) => (
        <label key={id} className="form-check">
          <input
            type="checkbox"
            checked={!edits[id]?.off}
            onChange={(event) =>
              onEdit(id, event.target.checked ? null : { off: true })
            }
          />
          {title}
        </label>
      ))}
    </fieldset>
  );
}
