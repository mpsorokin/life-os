import {
  withPart,
  type DraftRow,
  type ItemEdit,
} from '@/entities/planner/index.ts';
import { DAY, isTime, toMinutes, toTime } from '@/shared/lib/index.ts';
import { MinutesField } from './MinutesField.tsx';

interface Props {
  row: DraftRow;
  part: number;
  start: number; // of the day
  edit: ItemEdit | undefined;
  onEdit: (edit: ItemEdit | null) => void;
}

// Another hour or length for a part of the draft, or no place in the day at all
export default function DraftFields({ row, part, start, edit, onEdit }: Props) {
  const { item } = row;
  const place = row.parts[part];
  if (!place) return null;
  const change = (next: Partial<typeof place>) =>
    onEdit(
      withPart(row, edit, part, {
        start: next.start ?? place.start,
        minutes: next.minutes ?? place.minutes,
      }),
    );
  return (
    <div className="draft-fields">
      <label>
        Starts at
        <input
          type="time"
          value={toTime(place.start)}
          onChange={({ target: { value } }) => {
            if (!isTime(value)) return;
            const minute = toMinutes(value);
            // Before the start of the day it can only be the night after it.
            change({ start: minute < start ? minute + DAY : minute });
          }}
        />
      </label>
      {item.kind !== 'reminder' && (
        <MinutesField
          label="Minutes"
          value={place.minutes}
          onChange={(minutes) => change({ minutes })}
        />
      )}
      <div className="pills draft-buttons">
        {item.kind === 'task' && (
          <>
            <button
              type="button"
              onClick={() => onEdit({ ...edit, parts: [], rest: 'list' })}
            >
              Without an hour
            </button>
            <button
              type="button"
              onClick={() => onEdit({ ...edit, parts: [], rest: 'week' })}
            >
              To the week
            </button>
          </>
        )}
        <button type="button" onClick={() => onEdit({ off: true })}>
          Leave out
        </button>
        {edit && (
          <button type="button" onClick={() => onEdit(null)}>
            As in the template
          </button>
        )}
      </div>
    </div>
  );
}
