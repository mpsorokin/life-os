import { useState } from 'react';
import {
  DIRECTIONS,
  spanOn,
  startOn,
  type DayDraft,
  type ItemEdit,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { linesOf, noteOf, QUIET } from '../model.ts';
import DraftFields from './DraftFields.tsx';
import './startDay.css';

interface Props {
  planner: Planner;
  day: string;
  start: number; // of the day, in minutes
  draft: DayDraft;
  edits?: Record<string, ItemEdit>;
  onEdit?: (item: string, edit: ItemEdit | null) => void; // null: by its rule again
}

// The draft as a list: everything that dragging does can be done here with a
// keyboard or a finger. Without `onEdit` it is only for reading.
export function DraftList(props: Props) {
  const { planner, day, start, draft, edits = {}, onEdit } = props;
  const [open, setOpen] = useState<string | null>(null);
  const lines = linesOf(draft);
  const quiet = draft.rows.filter(({ state }) => QUIET[state]);
  return (
    <>
      <ul className="draft-list">
        {lines.map((line) => {
          const { key, row, part, standing } = line;
          const source = row?.item ?? standing?.source;
          const isPoint = line.start === line.end;
          const when = isPoint ? startOn(day, line.start) : spanOn(day, line);
          return (
            <li
              key={key}
              className="tinted"
              style={color(DIRECTIONS[source?.dir ?? 'life'].color)}
              data-standing={!row || undefined}
            >
              <span className="draft-time">{when}</span>
              <div>
                <b>{line.title}</b>
                <small>{noteOf(line, lines, planner, day, start)}</small>
              </div>
              {row && onEdit && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Change: ${line.title}, ${when}`}
                  aria-expanded={open === key}
                  onClick={() => setOpen(open === key ? null : key)}
                >
                  <Icon name="pencil" />
                </button>
              )}
              {row && onEdit && open === key && (
                <DraftFields
                  row={row}
                  part={part}
                  start={start}
                  edit={edits[row.item.id]}
                  onEdit={(edit) => onEdit(row.item.id, edit)}
                />
              )}
            </li>
          );
        })}
      </ul>
      {(quiet.length > 0 || draft.untimed.length > 0) && (
        <ul className="draft-quiet">
          {quiet.map(({ item, state }) => (
            <li key={item.id}>
              {item.title}: {QUIET[state]}
            </li>
          ))}
          {draft.untimed.length > 0 && (
            <li>
              {counted(draft.untimed.length, 'task')} of the day without an
              hour: {draft.untimed.map(({ title }) => title).join(', ')}
            </li>
          )}
        </ul>
      )}
    </>
  );
}
