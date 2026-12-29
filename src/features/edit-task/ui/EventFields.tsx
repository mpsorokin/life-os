import { useEffect } from 'react';
import { calendarStore } from '@/entities/account/index.ts';
import {
  DirectionPicker,
  eventDay,
  eventSpan,
  lengthLabel,
  projectChoices,
  ProjectSelect,
  removeEvent,
  saveEvent,
  timeAfter,
  useEditor,
  usePlanner,
} from '@/entities/planner/index.ts';
import {
  dayAndMonth,
  isDay,
  isTime,
  momentAt,
  toMinutes,
  useToday,
} from '@/shared/lib/index.ts';
import { FormActions } from '@/shared/ui/index.ts';
import type { Common, EventDraft } from '../model.ts';
import { TitleField } from './TitleField.tsx';

interface Props {
  draft: EventDraft;
  onValue: (value: Common) => void; // for the switch between a task and an event
  onClose: () => void;
}

const ABOUT = {
  event:
    'Stays where it is: nothing moves it but this form. It is not counted among the tasks.',
  block:
    'Keeps time for a project or for rest. Tasks inside it take no extra time.',
  reminder:
    'A mark on the day line that takes no time. The planner reminds of it at this minute while it is open, if that is on in Settings, Notifications.',
};

// A meeting, a block of time or a reminder, with real dates at both ends
export default function EventFields({ draft, onValue, onClose }: Props) {
  const planner = usePlanner(useToday());
  const { value, patch, ready, submit, remove } = useEditor(draft, {
    isReady: (event) =>
      event.title.trim() !== '' && isWhole(event) && !isBackwards(event),
    save: (event, id) => (p) =>
      saveEvent(p, { ...event, title: event.title.trim(), id }),
    remove: (id) => (p) => removeEvent(p, id),
    removed: `“${draft.title}” deleted`,
    onClose,
  });
  const { kind, date, time, end } = value;
  const projects = projectChoices(planner, value.project);

  useEffect(() => {
    const { title, dir, project } = value;
    onValue({ title, dir, project, date, time });
  }, [value, date, time, onValue]);

  // The end goes along with the start, so the length stays. Until there is an end,
  // it takes as long as a new task.
  const move = (to: { date: string; time: string }) => {
    const isReady = isDay(to.date) && isTime(to.time);
    const { start, end: until } = eventSpan(value, date);
    patch({
      ...to,
      end:
        end && isReady && isWhole(value)
          ? timeAfter(to.date, to.time, until - start)
          : end && isReady && !end.time
            ? timeAfter(to.date, to.time, calendarStore.get().taskMinutes)
            : end && isDay(to.date) && !isWhole(value)
              ? { ...end, date: to.date }
              : end,
    });
  };
  const plan = isWhole(value) ? eventDay(value) : date;

  return (
    <form onSubmit={submit}>
      <TitleField
        label="What it is"
        value={value.title}
        isNew={!draft.id}
        error="Write what it is, then it can be saved."
        onChange={(title) => patch({ title })}
      />
      <div className="form-pair">
        <label>
          {end ? 'Starts on' : 'Day'}
          <input
            type="date"
            value={date}
            onChange={(event) => move({ date: event.target.value, time })}
          />
        </label>
        <label>
          {end ? 'Starts at' : 'Time'}
          <input
            type="time"
            value={time}
            onChange={(event) => move({ date, time: event.target.value })}
          />
        </label>
      </div>
      {end && (
        <div className="form-pair">
          <label>
            Ends on
            <input
              type="date"
              min={date}
              value={end.date}
              onChange={(event) =>
                patch({ end: { ...end, date: event.target.value } })
              }
            />
          </label>
          <label>
            Ends at
            <input
              type="time"
              value={end.time}
              onChange={(event) =>
                patch({ end: { ...end, time: event.target.value } })
              }
            />
          </label>
        </div>
      )}
      <p
        className={
          isWhole(value) && isBackwards(value) ? 'form-error' : 'muted'
        }
        role="status"
      >
        {isWhole(value) &&
          (isBackwards(value)
            ? 'It has to end after it starts.'
            : [
                end && `Takes ${lengthLabel(realMinutes(value))}.`,
                plan !== date && `In the plan of ${dayAndMonth(plan)}.`,
              ]
                .filter(Boolean)
                .join(' '))}
      </p>
      <DirectionPicker value={value.dir} onChange={(dir) => patch({ dir })} />
      {projects.length > 0 && (
        <label>
          Project
          <ProjectSelect
            projects={projects}
            value={value.project}
            onChange={(project) => patch({ project: project ?? undefined })}
          />
        </label>
      )}
      <p className="muted">{ABOUT[kind]}</p>
      <FormActions ready={ready} onCancel={onClose} onRemove={remove} />
    </form>
  );
}

type When = Pick<EventDraft, 'date' | 'time' | 'end'>;

// A field is empty while a date or a time is being typed.
const isWhole = ({ date, time, end }: When) =>
  isDay(date) &&
  isTime(time) &&
  (end === null || (isDay(end.date) && isTime(end.time)));

// By real moments: a night when the clocks change is an hour longer or shorter.
const realMinutes = ({ date, time, end }: When) =>
  end === null
    ? 0
    : (momentAt(end.date, toMinutes(end.time)) -
        momentAt(date, toMinutes(time))) /
      60_000;

const isBackwards = (when: When) => when.end !== null && realMinutes(when) <= 0;
