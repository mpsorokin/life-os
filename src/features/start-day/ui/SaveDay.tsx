import { useState } from 'react';
import {
  changeWithUndo,
  DIRECTIONS,
  itemsFrom,
  lengthLabel,
  partsOfDay,
  saveTemplate,
  startOn,
  usePlanner,
} from '@/entities/planner/index.ts';
import {
  isDay,
  isTime,
  shortDate,
  toMinutes,
  toTime,
  uid,
} from '@/shared/lib/index.ts';
import { color, Dialog, Segment } from '@/shared/ui/index.ts';
import './startDay.css';

interface Props {
  day: string;
  today: string;
  onClose: () => void;
}

const MODES = [
  ['clock', 'As on the clock'],
  ['start', 'From the start of the day'],
] as const;

// Makes a template of what is planned for a day. What was done, the time spent and
// invoices do not go into it.
export function SaveDay({ day: first, today, onClose }: Props) {
  const planner = usePlanner(today);
  const [day, setDay] = useState(first);
  const [name, setName] = useState<string | null>(null);
  const [mode, setMode] = useState<'clock' | 'start'>('start');
  const [typed, setTyped] = useState<string | null>(null);
  const [out, setOut] = useState<string[]>([]);
  const [copied, setCopied] = useState<string[]>([]); // copies in place of links

  const parts = isDay(day) ? partsOfDay(planner, day) : [];
  const chosen = parts.filter(({ id }) => !out.includes(id));
  const from =
    typed ?? toTime(planner.dayStarts[day]?.start ?? parts[0]?.start ?? 8 * 60);
  const title = name ?? (isDay(day) ? `Like ${shortDate(day)}` : '');
  const ready =
    title.trim() !== '' &&
    chosen.length > 0 &&
    (mode === 'clock' || isTime(from));
  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((one) => one !== id) : [...list, id];

  return (
    <Dialog title="Save a day as a template" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          const items = itemsFrom(
            chosen.map((part) => ({
              ...part,
              follow: !copied.includes(part.id),
            })),
            mode === 'clock' ? null : toMinutes(from),
            uid,
          );
          const template = {
            ...{ id: uid(), kind: 'day' as const, name: title.trim(), items },
          };
          changeWithUndo(
            (p) => saveTemplate(p, template),
            `Template “${template.name}” saved`,
          );
          onClose();
        }}
      >
        <label>
          Name
          <input
            data-autofocus=""
            value={title}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Day
          <input
            type="date"
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </label>
        <fieldset>
          <legend>Hours</legend>
          <Segment options={MODES} value={mode} onChange={setMode} />
        </fieldset>
        {mode === 'start' && (
          <label>
            The day started at
            <input
              type="time"
              value={from}
              onChange={(event) => setTyped(event.target.value)}
            />
          </label>
        )}
        <fieldset>
          <legend>What goes in</legend>
          {parts.length === 0 && (
            <p className="muted">Nothing is planned for this day.</p>
          )}
          <ul className="save-parts">
            {parts.map((part) => (
              <li
                key={part.id}
                className="tinted"
                style={color(DIRECTIONS[part.source.dir].color)}
              >
                <label className="form-check">
                  <input
                    type="checkbox"
                    checked={!out.includes(part.id)}
                    onChange={() => setOut(toggle(out, part.id))}
                  />
                  <span>
                    {part.title}
                    <small>
                      {[
                        part.start === null
                          ? 'no hour'
                          : startOn(day, part.start),
                        part.minutes > 0 && lengthLabel(part.minutes),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </small>
                  </span>
                </label>
                {part.repeat && !out.includes(part.id) && (
                  <label className="form-check">
                    <input
                      type="checkbox"
                      checked={!copied.includes(part.id)}
                      onChange={() => setCopied(toggle(copied, part.id))}
                    />
                    Follow its series and make no copy
                  </label>
                )}
              </li>
            ))}
          </ul>
        </fieldset>
        <p className="muted">
          What was done, the time spent and invoices stay out of the template.
        </p>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!ready}>
            Save the template
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
