import {
  lengthLabel,
  type DayDraft,
  type ItemEdit,
} from '@/entities/planner/index.ts';
import { isOut } from '../model.ts';
import { MinutesField } from './MinutesField.tsx';

interface Props {
  draft: DayDraft;
  edits: Record<string, ItemEdit>;
  onEdit: (item: string, edit: ItemEdit | null) => void;
}

// What has no place in the day and what becomes of it. Until something is chosen it
// stays out of the plan, and says so.
export default function Unplaced({ draft, edits, onEdit }: Props) {
  const rows = draft.rows.filter(isOut);
  if (rows.length === 0) return null;
  return (
    <section className="box strong unplaced" aria-label="Without a place">
      <h3 tabIndex={-1}>Without a place</h3>
      <ul>
        {rows.map(({ item, missing, state, rest, parts, minutes }) => {
          const { id, title } = item;
          const edit = edits[id];
          const off = state === 'off';
          const choose = (to: ItemEdit['rest']) => ({
            ...edit,
            off: undefined,
            rest: to,
            ...(off && { parts: [] }),
          });
          const targets = [
            ['week', 'To the week'],
            ['list', 'This day, no hour'],
          ] as const;
          return (
            <li key={id}>
              <b className="row-title">{title}</b>
              <small>
                {off
                  ? 'left out'
                  : parts.length > 0
                    ? `${lengthLabel(missing)} of ${lengthLabel(minutes)} did not fit`
                    : edit?.parts
                      ? lengthLabel(missing)
                      : `${lengthLabel(missing)} did not fit`}
                {!off && !rest && ', stays out of the plan'}
              </small>
              <div
                className="pills draft-buttons"
                role="group"
                aria-label={title}
              >
                {item.kind === 'task' &&
                  targets.map(([to, name]) => (
                    <button
                      type="button"
                      key={to}
                      aria-pressed={!off && rest === to}
                      onClick={() => onEdit(id, choose(to))}
                    >
                      {name}
                    </button>
                  ))}
                <button
                  type="button"
                  aria-pressed={off || rest === null}
                  onClick={() =>
                    onEdit(
                      id,
                      parts.length > 0
                        ? { ...edit, rest: undefined }
                        : { off: true },
                    )
                  }
                >
                  {parts.length > 0 ? 'Leave the rest out' : 'Skip'}
                </button>
                {edit && (
                  <button type="button" onClick={() => onEdit(id, null)}>
                    As in the template
                  </button>
                )}
              </div>
              {!off && !edit?.parts && (
                <MinutesField
                  label="Change the length, minutes"
                  value={edit?.minutes ?? item.minutes}
                  onChange={(value) => onEdit(id, { ...edit, minutes: value })}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
