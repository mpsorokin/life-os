import { useState } from 'react';
import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  changeWithUndo,
  comesTwice,
  currentPlanner,
  dueLabel,
  findTask,
  HORIZONS,
  isLatePlace,
  isPlaceFree,
  lengthLabel,
  moveOptions,
  moveSeries,
  occurrenceDay,
  placeOn,
  placeTask,
  previewSeries,
  repeatOf,
  ruleLabel,
  suggestPlaces,
  usePlanner,
  type PartOfDay,
  type MoveId,
  type MoveOption,
  type Place,
  type Planner,
  type Search,
  type Task,
} from '@/entities/planner/index.ts';
import {
  counted,
  dayAndMonthShort,
  dayWindow,
  isDay,
  momentAt,
  planDay,
  shortDate,
  uid,
  useNow,
  useStoredValue,
  weekdayShort,
} from '@/shared/lib/index.ts';
import { Dialog, Icon, Segment } from '@/shared/ui/index.ts';
import {
  editTask,
  LENGTHS,
  movedTask,
  scheduleTask,
  whenLabel,
  type MoveRequest,
} from '../model.ts';
import './moveTask.css';

const close = () => movedTask.set(null);

const NAMES: Record<MoveId, string> = {
  later: 'Later today',
  morning: 'Tomorrow morning',
  evening: 'Tomorrow evening',
  saturday: 'This weekend, Saturday',
  sunday: 'This weekend, Sunday',
  week: 'Next week',
  someday: 'Someday',
};
const WHERE = [
  ['all', 'Any hours'],
  ['work', 'Working'],
  ['personal', 'Personal'],
] as const;
const PARTS = [
  ['any', 'Any time'],
  ['morning', 'Morning'],
  ['afternoon', 'Afternoon'],
  ['evening', 'Evening'],
] as const;
const SCOPES = [
  ['one', 'Only this one'],
  ['later', 'This and later'],
] as const;

const SHOWN = 3; // windows on top

type Scope = (typeof SCOPES)[number][0];

const daysLabel = (days: string[], isWeekly: boolean) =>
  days
    .map((day) =>
      isWeekly
        ? `week of ${dayAndMonthShort(day)}`
        : `${weekdayShort(day)} ${dayAndMonthShort(day)}`,
    )
    .join(', ');

interface ChoiceProps {
  name: string;
  about?: string;
  warning: string;
  onChoose: () => void;
}

function Choice({ name, about, warning, onChoose }: ChoiceProps) {
  return (
    <li>
      <button type="button" onClick={onChoose}>
        <b>{name}</b>
        {about && <span>{about}</span>}
        {warning && <em>{warning}</em>}
      </button>
    </li>
  );
}

interface OptionsProps {
  label: string;
  items: MoveOption[];
  notesOf: (place: Place) => string;
  reasonOf: (option: Omit<MoveOption, 'place'>) => string;
  onChoose: (place: Place) => void;
}

// An option without a place keeps its line: it says why there is no room.
function Options(props: OptionsProps) {
  return (
    <ul className="move-options" aria-label={props.label}>
      {props.items.map(({ place, ...option }) =>
        place ? (
          <Choice
            key={option.id}
            name={NAMES[option.id]}
            about={option.id === 'someday' ? 'No date' : whenLabel(place)}
            warning={props.notesOf(place)}
            onChoose={() => props.onChoose(place)}
          />
        ) : (
          <li key={option.id} className="move-none">
            <b>{NAMES[option.id]}</b>
            <span>{props.reasonOf(option)}</span>
          </li>
        ),
      )}
    </ul>
  );
}

interface ConfirmProps {
  planner: Planner;
  task: Task;
  place: Place;
  onMove: () => void;
  onBack: () => void;
}

// What a move of the whole series changes, before it is made
function ConfirmSeries(props: ConfirmProps) {
  const { planner, task, place, onMove, onBack } = props;
  const { was, will, dropped } = previewSeries(planner, task.id, place);
  const repeat = repeatOf(planner, task.id);
  return (
    <section className="move-series" aria-label="What will change">
      <p>
        <b>{task.title}</b> moves with all later repeats to {whenLabel(place)}.
        The ones before it stay.
      </p>
      <dl>
        <dt>Now</dt>
        <dd>{daysLabel(was, repeat?.weekly ?? false)}</dd>
        <dt>Then</dt>
        <dd>{daysLabel(will, !place.date)}</dd>
      </dl>
      {dropped > 0 && (
        <p className="muted">
          {counted(dropped, 'later repeat')} changed by hand will follow the new
          rule too.
        </p>
      )}
      {repeat?.due && (
        <p className="muted">
          Deadlines move along, as many days after each repeat as now.
        </p>
      )}
      {place.time && (
        <p className="muted">
          The time was checked for the first of these days only.
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="btn" data-autofocus onClick={onMove}>
          Move the series
        </button>
        <button type="button" className="btn soft" onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}

// Every way to move one task, with the exact place it leads to. The windows are
// counted on the device from the plan, so it works without a network.
function MoveForm({ task, onMoved }: MoveRequest & { task: Task }) {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const repeat = repeatOf(planner, task.id);

  const [length, setLength] = useState(task.minutes);
  const [where, setWhere] = useState<(typeof WHERE)[number][0]>(
    !calendar.work ? 'all' : task.project ? 'work' : 'personal',
  );
  const [part, setPart] = useState<(typeof PARTS)[number][0]>('any');
  const [days, setDays] = useState<number>(HORIZONS[0]);
  const [day, setDay] = useState('');
  const [scope, setScope] = useState<Scope>('one');
  const [chosen, setChosen] = useState<Place | null>(null);
  const [isGone, setGone] = useState(false);
  const [asksMore, setMore] = useState<boolean | null>(null);

  const minutes = length ?? calendar.taskMinutes;
  const searchAt = (moment: number): Search => ({
    minutes,
    now: moment,
    buffer: calendar.buffer,
    step: calendar.step,
    shortest: calendar.shortest,
    allowedOn: (date) => availableOn(calendar, date)[where] ?? [],
  });
  const search = searchAt(now.getTime());
  const isSeries = repeat !== undefined && scope === 'later';
  const from = occurrenceDay(task.id) ?? '';
  // A series starts anew no earlier than the repeat it is cut at. Only one for whole
  // weeks can move to a week. Its deadlines go along, so they limit nothing.
  const isAllowed = ({ date, week }: Place) => {
    const to = date ?? (repeat?.weekly ? week : null);
    return !isSeries || (typeof to === 'string' && to >= from);
  };
  const subject = isSeries ? { ...task, due: undefined } : task;

  const move = (place: Place) => {
    close();
    // Without an hour the length changes only if it was set here.
    const full: Place = {
      ...place,
      ...(!place.time && length !== undefined && { minutes: length }),
    };
    const id = uid();
    onMoved?.();
    changeWithUndo(
      (plan) =>
        isSeries
          ? moveSeries(plan, task.id, full, id)
          : placeTask(plan, task.id, full),
      `${task.title}: ${isSeries ? 'this and later, from ' : ''}${whenLabel(full)}`,
    );
  };
  // The minute may have passed, or another tab has planned something there.
  const choose = (place: Place) => {
    if (!isPlaceFree(currentPlanner(), task, place, searchAt(Date.now()))) {
      setGone(true);
      return;
    }
    setGone(false);
    if (isSeries) setChosen(place);
    else move(place);
  };

  if (chosen)
    return (
      <ConfirmSeries
        planner={planner}
        task={task}
        place={chosen}
        onMove={() => move(chosen)}
        onBack={() => setChosen(null)}
      />
    );

  const lengths = [...new Set([...LENGTHS, minutes])].sort((a, b) => a - b);
  const noRoom = `No free window of ${lengthLabel(minutes)}`;
  const reasonOf = ({ isOff, day: date, id }: Omit<MoveOption, 'place'>) =>
    isOff
      ? `No time for plans on ${shortDate(date ?? today)}`
      : id === 'later'
        ? `${noRoom} is left today`
        : noRoom;
  const notesOf = (place: Place) =>
    [
      !isSeries &&
        comesTwice(planner, task, place) &&
        'it already repeats then',
      isLatePlace(subject, place, minutes) && 'after the deadline',
    ]
      .filter(Boolean)
      .join(', ');

  const dayStart = dayWindow().start;
  const options = moveOptions(planner, task, search).filter(
    ({ place }) => !place || isAllowed(place),
  );
  const { list, isDueTight, isAllAbove } = suggestPlaces(
    planner,
    subject,
    isSeries
      ? { ...search, now: Math.max(search.now, momentAt(from, dayStart)) }
      : search,
    days,
    part === 'any' ? undefined : (part satisfies PartOfDay),
    options.flatMap(({ place }) => place ?? []),
  );
  // On top only the nearest windows that keep the deadline. If nothing keeps it, the
  // nearest ones say so themselves and the search is open at once.
  const loose = options.filter((option) => option.day === null);
  const timed = options.filter((option) => option.day !== null);
  const inTime = timed.filter(
    ({ place }) => !place || !isLatePlace(subject, place, minutes),
  );
  const top = (inTime.length > 0 ? inTime : timed).slice(0, SHOWN);
  const others = timed.filter((option) => !top.includes(option));
  const isMore =
    asksMore ??
    !top.some(({ place }) => place && !isLatePlace(subject, place, minutes));
  const isAhead = isDay(day) && day >= today;
  const wholeDay: Place = { date: day, time: null };
  const byHand = isAhead && isAllowed(wholeDay);
  const onDay = byHand ? placeOn(planner, task, day, search) : null;

  const shown = { notesOf, reasonOf, onChoose: choose };

  return (
    <div className="move-task">
      <p>
        <b>{task.title}</b>
        <span className="row-note">
          {[whenLabel(task), task.due && dueLabel(task.due)]
            .filter(Boolean)
            .join(', ')}
        </span>
      </p>
      {isGone && (
        <p role="alert">
          That window is not free any more, nothing was changed. These are the
          ones there are now.
        </p>
      )}
      {repeat && (
        <fieldset>
          <legend>Repeats {ruleLabel(repeat.rule)}. What to move?</legend>
          <Segment options={SCOPES} value={scope} onChange={setScope} />
        </fieldset>
      )}
      <label>
        How long it takes
        <select
          value={minutes}
          onChange={(event) => setLength(Number(event.target.value))}
        >
          {lengths.map((value) => (
            <option key={value} value={value}>
              {lengthLabel(value)}
              {length === undefined && value === minutes && ', a guess'}
            </option>
          ))}
        </select>
      </label>
      {top.length > 0 && <Options label="Move to" items={top} {...shown} />}
      <Options label="Move without an hour" items={loose} {...shown} />
      <section aria-label="Another day">
        <label>
          Another day
          <input
            type="date"
            min={today}
            value={day}
            onChange={(event) => setDay(event.target.value)}
          />
        </label>
        {isDay(day) && !byHand && (
          <p role="alert">
            {isAhead
              ? 'A series cannot move to a day before this repeat.'
              : 'This day has passed.'}
          </p>
        )}
        {byHand && (
          <ul className="move-options">
            {onDay && (
              <Choice
                name={whenLabel(onDay)}
                about="the first window"
                warning={notesOf(onDay)}
                onChoose={() => choose(onDay)}
              />
            )}
            <Choice
              name={`${shortDate(day)}, no hour`}
              about={onDay ? '' : `${noRoom} on this day`}
              warning={notesOf(wholeDay)}
              onChoose={() => choose(wholeDay)}
            />
          </ul>
        )}
      </section>
      {!isSeries && (
        <button
          type="button"
          className="add"
          onClick={() => {
            close();
            // Only what was set here: a guessed length stays a guess.
            scheduleTask(task, {
              date: byHand ? day : (task.date ?? today),
              minutes: length,
            });
          }}
        >
          <Icon name="calendar-clock" />
          Choose date & time
        </button>
      )}
      <button
        type="button"
        className="add"
        aria-expanded={isMore}
        onClick={() => setMore(!isMore)}
      >
        <Icon name="search" />
        Look for another window
      </button>
      {isMore && (
        <>
          {calendar.work && (
            <fieldset>
              <legend>In which hours</legend>
              <Segment options={WHERE} value={where} onChange={setWhere} />
            </fieldset>
          )}
          {others.length > 0 && (
            <Options label="More windows" items={others} {...shown} />
          )}
          <section aria-label="Next available">
            <h3>Next available</h3>
            <Segment
              label="Part of the day"
              options={PARTS}
              value={part}
              onChange={setPart}
            />
            <ul className="move-options">
              {list.map(({ place, why }) => (
                <Choice
                  key={`${place.date} ${place.time}`}
                  name={whenLabel(place)}
                  about={why}
                  warning={notesOf(place)}
                  onChoose={() => choose(place)}
                />
              ))}
            </ul>
            {list.length === 0 &&
              (isDueTight && task.due ? (
                <>
                  <p role="status">
                    {noRoom} is left before the deadline, {dueLabel(task.due)}.
                    The deadline stays as it is. Make the task shorter, choose a
                    day by hand or change the deadline.
                  </p>
                  <button
                    type="button"
                    className="add"
                    onClick={() => {
                      close();
                      editTask(task);
                    }}
                  >
                    <Icon name="flag" />
                    Change the deadline
                  </button>
                </>
              ) : (
                <p role="status">
                  {isAllAbove
                    ? `There are no other free windows in the next ${counted(days, 'day')}.`
                    : `${noRoom} in the next ${counted(days, 'day')}.`}
                </p>
              ))}
            {days === HORIZONS[0] && !isDueTight && list.length < 3 && (
              <button
                type="button"
                className="add"
                onClick={() => setDays(HORIZONS[1])}
              >
                <Icon name="search" />
                Look four weeks ahead
              </button>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default function MoveDialog({ request }: { request: MoveRequest }) {
  const now = useNow();
  const planner = usePlanner(planDay(now));
  const task = findTask(planner, request.id);
  if (!task) return null;
  return (
    <Dialog title="Move the task" onClose={close}>
      <MoveForm key={request.id} {...request} task={task} />
    </Dialog>
  );
}
