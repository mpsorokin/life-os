import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { calendarStore } from '@/entities/account/index.ts';
import {
  applyDay,
  changeWithUndo,
  dayTemplates,
  draftDay,
  editsOf,
  usePlanner,
  type DayPlan,
  type ItemEdit,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import {
  isDay,
  longDate,
  PHONE,
  toTime,
  uid,
  useMedia,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { Dialog, Fold, Icon } from '@/shared/ui/index.ts';
import {
  changesOf,
  hoursOn,
  isTooLate,
  lostOf,
  readHours,
  roomOf,
  withEdit,
} from '../model.ts';
import { DraftList } from './DraftList.tsx';
import DraftLine from './DraftLine.tsx';
import Optional from './Optional.tsx';
import { SaveDay } from './SaveDay.tsx';
import Unplaced from './Unplaced.tsx';
import './startDay.css';

interface Props {
  day: string;
  today: string;
  template?: string; // the one to begin with
  onClose: () => void;
}

// The one the day was started with, or else the last one that was used
function usualTemplate(planner: Planner, day: string): string | null {
  const known = dayTemplates(planner).filter(({ archived }) => !archived);
  const used = Object.entries(planner.dayStarts)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([, { template }]) => template);
  return (
    [planner.dayStarts[day]?.template, ...used].find((id) =>
      known.some((template) => template.id === id),
    ) ??
    known[0]?.id ??
    null
  );
}

// Plans a day by a template from the moment it really starts. Everything here is a
// draft: the plan changes only with the button at the bottom, and all at once.
export default function StartDayDialog(props: Props) {
  const { day: first, today, template, onClose } = props;
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const isPhone = useMedia(PHONE);
  // The draft does not move under the hands while the clock goes on.
  const [now, setNow] = useState(() => Date.now());
  const fieldsOf = (date: string, at: number) => {
    const known = planner.dayStarts[date] ?? hoursOn(calendar, date, today, at);
    return { start: toTime(known.start), until: toTime(known.until) };
  };
  const [day, setDay] = useState(first);
  const [chosen, setChosen] = useState(
    () => template ?? usualTemplate(planner, first),
  );
  const [hours, setHours] = useState(() => fieldsOf(first, now));
  const [edits, setEdits] = useState(() =>
    editsOf(planner, first, chosen ?? ''),
  );
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const templates = dayTemplates(planner).filter(
    ({ archived, id }) => !archived || id === chosen,
  );
  const current = templates.find(({ id }) => id === chosen);
  const span = readHours(hours.start, hours.until);
  const ready = isDay(day) && day >= today && span !== null && !isTooLate(span);

  if (saving)
    return (
      <SaveDay day={isDay(day) ? day : first} today={today} onClose={onClose} />
    );
  if (!current)
    return (
      <Dialog title="Start my day" onClose={onClose}>
        <p className="muted">
          There are no templates of days.{' '}
          <Link to={PATHS.templates} onClick={onClose}>
            Make the first one
          </Link>
        </p>
      </Dialog>
    );

  const plan: DayPlan | null = ready ? { day, ...span, edits } : null;
  const draftFor = (ask: DayPlan) =>
    draftDay(planner, current, ask, calendar, now);
  const draft = plan && draftFor(plan);
  const setEdit = (item: string, edit: ItemEdit | null) =>
    setEdits(withEdit(edits, item, edit));
  const changes = draft ? changesOf(draft) : '';
  const lost = draft ? lostOf(draft) : '';

  const save = () => {
    if (!plan || !changes) return;
    const made = { newId: uid, created: today };
    changeWithUndo(
      (p) => applyDay(p, current, plan, calendar, now, made),
      `${current.name}: ${changes}`,
    );
    onClose();
  };

  return (
    <Dialog
      title={
        day === today
          ? 'Start my day'
          : `Plan ${isDay(day) ? longDate(day) : 'a day'}`
      }
      onClose={onClose}
    >
      <form
        className="start-day"
        ref={form}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="start-fields">
          <label>
            Template
            <select
              value={current.id}
              onChange={({ target: { value } }) => {
                setChosen(value);
                setEdits(editsOf(planner, day, value));
              }}
            >
              {templates.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Day
            <input
              type="date"
              min={today}
              value={day}
              onChange={({ target: { value } }) => {
                setDay(value);
                if (!isDay(value)) return;
                setHours(fieldsOf(value, now));
                setEdits(editsOf(planner, value, current.id));
              }}
            />
          </label>
          <label>
            The day starts at
            <input
              type="time"
              value={hours.start}
              onChange={(event) =>
                setHours({ ...hours, start: event.target.value })
              }
            />
          </label>
          <label>
            Plan until
            <input
              type="time"
              value={hours.until}
              onChange={(event) =>
                setHours({ ...hours, until: event.target.value })
              }
            />
          </label>
          {day === today && (
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                const at = Date.now();
                const { start } = hoursOn(calendar, day, today, at);
                setNow(at);
                setHours({ ...hours, start: toTime(start) });
              }}
            >
              Start now
            </button>
          )}
        </div>
        {!ready && (
          <p className="muted" role="alert">
            {span && isTooLate(span)
              ? 'A day can be planned until 6:00 of the next one.'
              : isDay(day) && day < today
                ? 'This day has passed.'
                : 'Choose the day and when it starts and ends.'}
          </p>
        )}
        <Optional
          template={current}
          draft={draft}
          edits={edits}
          onEdit={setEdit}
        />
        {plan && draft && (
          <div className="start-draft">
            <div>
              <Unplaced draft={draft} edits={edits} onEdit={setEdit} />
              <DraftList
                planner={planner}
                day={day}
                start={plan.start}
                draft={draft}
                edits={edits}
                onEdit={setEdit}
              />
            </div>
            {/* On a phone the list does it all, and the hours can be opened. */}
            <Fold key={String(isPhone)} open={!isPhone} title="By the hour">
              {() => (
                <>
                  <DraftLine
                    key={day}
                    plan={plan}
                    today={today}
                    now={new Date(now)}
                    step={calendar.step}
                    draftWith={(item, edit) =>
                      item && edit
                        ? draftFor({
                            ...plan,
                            edits: { ...edits, [item]: edit },
                          })
                        : draft
                    }
                    onEdit={setEdit}
                  />
                  <p className="muted">
                    Drag what is new, or move it with arrows. Shift with arrows
                    changes the length.
                  </p>
                </>
              )}
            </Fold>
          </div>
        )}
        <div className="start-bar">
          <p
            role="status"
            data-short={(draft && draft.missing > 0) || undefined}
          >
            {draft && `${changes || 'Nothing to change'}. ${roomOf(draft)}.`}
          </p>
          {lost && (
            <button
              type="button"
              className="add"
              onClick={() => {
                const list =
                  form.current?.querySelector<HTMLElement>('.unplaced h3');
                list?.focus({ preventScroll: true });
                list?.scrollIntoView({ block: 'center' });
              }}
            >
              <Icon name="chevron-up" />
              {lost}
            </button>
          )}
          <div className="form-actions">
            <button type="submit" className="btn" disabled={!changes}>
              Save the plan
            </button>
            <button type="button" className="btn soft" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
        <button type="button" className="add" onClick={() => setSaving(true)}>
          <Icon name="file-text" />
          Save this day as a template instead
        </button>
      </form>
    </Dialog>
  );
}
