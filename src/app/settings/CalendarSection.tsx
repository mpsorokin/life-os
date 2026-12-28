import {
  BUFFERS,
  LATEST_HOUR,
  SHORTEST,
  STEPS,
  TASK_MINUTES,
  type CalendarSettings,
} from '@/entities/account/index.ts';
import { lengthLabel } from '@/entities/planner/index.ts';
import { DAY, DAY_ENDS, hourLabel } from '@/shared/lib/index.ts';
import { Segment, WeekdayPicker } from '@/shared/ui/index.ts';
import Check from './Check.tsx';
import type { SectionProps } from './draft.ts';
import { MinutesSelect, TimeField } from './Fields.tsx';

const VIEWS = [
  ['days', 'Days'],
  ['hours', 'Hours'],
  ['month', 'Month'],
  ['year', 'Year'],
] as const;

const hours = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => (from + i) * 60);
const FROM = hours(0, 12);
const TO = hours(13, LATEST_HOUR);
const nextDay = (minutes: number) =>
  `${hourLabel(minutes)}${minutes > DAY ? ', next day' : ''}`;
const dayEnd = (minutes: number) =>
  minutes === 0 ? 'At midnight' : `At ${hourLabel(minutes)}, next day`;
const pauseName = (minutes: number) =>
  minutes === 0 ? 'None' : lengthLabel(minutes);

export default function CalendarSection({ draft, patch }: SectionProps) {
  const { calendar, formats } = draft;
  const change = (part: Partial<CalendarSettings>) =>
    patch({ calendar: { ...calendar, ...part } });

  return (
    <>
      <fieldset>
        <legend>Planner opens with</legend>
        <Segment
          options={VIEWS}
          value={calendar.view}
          onChange={(view) => change({ view })}
        />
      </fieldset>
      <div className="form-pair">
        <MinutesSelect
          label="Show hours from"
          value={calendar.shownFrom}
          options={FROM}
          name={hourLabel}
          onChange={(shownFrom) => change({ shownFrom })}
        />
        <MinutesSelect
          label="Show hours to"
          value={calendar.shownTo}
          options={TO}
          name={nextDay}
          onChange={(shownTo) => change({ shownTo })}
        />
        <MinutesSelect
          label="A new task takes"
          value={calendar.taskMinutes}
          options={TASK_MINUTES}
          name={lengthLabel}
          onChange={(taskMinutes) => change({ taskMinutes })}
        />
        <MinutesSelect
          label="Dragging moves by"
          value={calendar.step}
          options={STEPS}
          name={lengthLabel}
          onChange={(step) => change({ step })}
        />
      </div>
      <p className="muted">
        A task outside these hours makes the scale longer, so it stays visible.
      </p>
      <MinutesSelect
        label="A day ends"
        value={formats.dayEnds}
        options={[...DAY_ENDS]}
        name={dayEnd}
        onChange={(dayEnds) => patch({ formats: { ...formats, dayEnds } })}
      />
      <p className="muted">
        Until then Today keeps the plan of the evening. Events and deadlines
        keep their real dates.
      </p>
      <WeekdayPicker
        label="Days for plans"
        days={calendar.planDays}
        onChange={(planDays) => change({ planDays })}
      />
      <div className="form-pair">
        <TimeField
          label="Time for plans from"
          value={calendar.planFrom}
          onChange={(planFrom) => change({ planFrom })}
        />
        <TimeField
          label="Time for plans to"
          value={calendar.planTo}
          onChange={(planTo) => change({ planTo })}
        />
        <MinutesSelect
          label="Pause around plans"
          value={calendar.buffer}
          options={BUFFERS}
          name={pauseName}
          onChange={(buffer) => change({ buffer })}
        />
        <MinutesSelect
          label="Free time counts from"
          value={calendar.shortest}
          options={SHORTEST}
          name={lengthLabel}
          onChange={(shortest) => change({ shortest })}
        />
      </div>
      <p className="muted">
        Free time and how full a day is are counted inside these hours. An end
        that is not later than the start is on the next day.
      </p>
      <fieldset className="settings-checks">
        <legend>Show in the planner</legend>
        <Check
          checked={calendar.weekends}
          onChange={(weekends) => change({ weekends })}
        >
          Weekends without plans
        </Check>
        <Check
          checked={calendar.completed}
          onChange={(completed) => change({ completed })}
        >
          Completed tasks
        </Check>
        <Check
          checked={calendar.overlaps}
          onChange={(overlaps) => change({ overlaps })}
        >
          Overlaps of tasks
        </Check>
        <Check checked={calendar.load} onChange={(load) => change({ load })}>
          How full the days are
        </Check>
        <Check
          checked={calendar.weekNumbers}
          onChange={(weekNumbers) => change({ weekNumbers })}
        >
          Week numbers
        </Check>
        <Check checked={calendar.work} onChange={(work) => change({ work })}>
          Working hours
        </Check>
      </fieldset>
      {calendar.work && (
        <>
          <WeekdayPicker
            label="Working days"
            days={calendar.workDays}
            onChange={(workDays) => change({ workDays })}
          />
          <div className="form-pair">
            <TimeField
              label="Work from"
              value={calendar.workFrom}
              onChange={(workFrom) => change({ workFrom })}
            />
            <TimeField
              label="Work to"
              value={calendar.workTo}
              onChange={(workTo) => change({ workTo })}
            />
            <TimeField
              label="Break from, if any"
              value={calendar.breakFrom}
              onChange={(breakFrom) => change({ breakFrom })}
            />
            <TimeField
              label="Break to"
              value={calendar.breakTo}
              onChange={(breakTo) => change({ breakTo })}
            />
          </div>
        </>
      )}
      <p className="muted">
        Weeks start on Monday: tasks for a week are tied to it.
      </p>
    </>
  );
}
