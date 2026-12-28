import { useState } from 'react';
import { calendarStore } from '@/entities/account/index.ts';
import {
  applyWeek,
  changeWithUndo,
  draftWeek,
  lengthLabel,
  usePlanner,
  type ItemEdit,
  type WeekTemplate,
} from '@/entities/planner/index.ts';
import { changesOf, DraftEditor, hoursOn } from '@/features/start-day/index.ts';
import {
  addDays,
  counted,
  longDate,
  mondayOf,
  uid,
  useStoredValue,
  weekLabel,
} from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';

interface Props {
  template: WeekTemplate;
  day: string; // a day of the week to begin with
  today: string;
  onClose: () => void;
}

const WEEKS = [0, 7, 14, 21];

// What a week would get, day by day. The days are planned from the hour in the
// settings, and any of them can be started again from Today.
export default function ApplyWeek({ template, day, today, onClose }: Props) {
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const [now] = useState(() => Date.now());
  const [monday, setMonday] = useState(() => mondayOf(day));
  // What was switched by hand: without it a day started otherwise stays out
  const [switched, setSwitched] = useState<Record<string, boolean>>({});
  // What was changed in a day for this week only, by day
  const [edits, setEdits] = useState<Record<string, Record<string, ItemEdit>>>(
    {},
  );
  const [open, setOpen] = useState<string | null>(null);
  const draft = draftWeek(
    planner,
    template,
    monday,
    today,
    (date) => hoursOn(calendar, date, today, now),
    calendar,
    now,
    edits,
  );
  const weeks = [
    ...new Set([
      ...WEEKS.map((n) => addDays(mondayOf(today), n)),
      mondayOf(day),
    ]),
  ].sort();
  const isOn = (key: string, usual: boolean) => switched[key] ?? usual;
  const days = draft.days.filter(({ day: d, other }) => isOn(d, !other));
  const results = draft.results.filter(
    ({ id, there }) => !there && isOn(id, true),
  );
  const count =
    results.length +
    days.reduce(
      (sum, { draft: { added, changed, gone } }) =>
        sum + added + changed + gone.length,
      0,
    );

  return (
    <Dialog title={template.name} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (count === 0) return;
          changeWithUndo(
            (p) =>
              applyWeek(
                p,
                template,
                draft,
                {
                  days: days.map((one) => one.day),
                  results: results.map(({ id }) => id),
                },
                calendar,
                now,
                { newId: uid, created: today },
              ),
            `${template.name}: ${counted(count, 'change')} in the week of ${weekLabel(monday)}`,
          );
          onClose();
        }}
      >
        <label>
          Week
          <select
            value={monday}
            onChange={(event) => {
              setMonday(event.target.value);
              setSwitched({});
              setEdits({});
              setOpen(null);
            }}
          >
            {weeks.map((week) => (
              <option key={week} value={week}>
                {week === mondayOf(today) && 'This one: '}
                {weekLabel(week)}
              </option>
            ))}
          </select>
        </label>
        <ul className="save-parts">
          {draft.days.map(
            ({ day: date, template: own, plan, draft: part, other }) => (
              <li key={date}>
                <label className="form-check">
                  <input
                    type="checkbox"
                    checked={isOn(date, !other)}
                    onChange={(event) =>
                      setSwitched({ ...switched, [date]: event.target.checked })
                    }
                  />
                  <span>
                    {longDate(date)}: {own.name}
                    <small>
                      {[
                        other && 'started with another template',
                        changesOf(part) || 'nothing to change',
                        part.missing > 0 &&
                          `${lengthLabel(part.missing)} would not fit: ${part.rows
                            .filter((row) => row.missing > 0 && !row.rest)
                            .map(({ item }) => item.title)
                            .join(', ')}`,
                      ]
                        .filter(Boolean)
                        .join('. ')}
                    </small>
                  </span>
                </label>
                {isOn(date, !other) && (
                  <button
                    type="button"
                    className="add"
                    aria-expanded={open === date}
                    aria-label={`Change ${longDate(date)}`}
                    onClick={() => setOpen(open === date ? null : date)}
                  >
                    <Icon name="pencil" />
                    {open === date
                      ? 'Close the day'
                      : edits[date]
                        ? 'Change the day, changed already'
                        : 'Change the day'}
                  </button>
                )}
                {open === date && isOn(date, !other) && (
                  <DraftEditor
                    planner={planner}
                    template={own}
                    plan={plan}
                    draft={part}
                    onEdits={(next) => setEdits({ ...edits, [date]: next })}
                  />
                )}
              </li>
            ),
          )}
          {draft.results.map(({ id, title, there }) => (
            <li key={id}>
              <label className="form-check">
                <input
                  type="checkbox"
                  disabled={there}
                  checked={there || isOn(id, true)}
                  onChange={(event) =>
                    setSwitched({ ...switched, [id]: event.target.checked })
                  }
                />
                <span>
                  {title}
                  <small>
                    {there ? 'there already' : 'for the week, without a day'}
                  </small>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {draft.days.length + draft.results.length === 0 && (
          <p className="muted">Its days in this week have passed.</p>
        )}
        <p className="muted">
          What does not fit stays out of the plan, unless you change its day
          here. Until Plan the week nothing is stored, the changes of days
          included.
        </p>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={count === 0}>
            Plan the week
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
