import {
  STEPS,
  TASK_MINUTES,
  type CalendarSettings,
} from '@/entities/account/index.ts';
import { lengthLabel } from '@/entities/planner/index.ts';
import { hourLabel } from '@/shared/lib/index.ts';
import { Segment, WeekdayPicker } from '@/shared/ui/index.ts';
import Check from './Check.tsx';
import type { SectionProps } from './draft.ts';

const VIEWS = [
  ['days', 'Days'],
  ['hours', 'Hours'],
  ['month', 'Month'],
  ['year', 'Year'],
] as const;

const hours = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => (from + i) * 60);
const FROM = hours(0, 12);
const TO = hours(13, 24);

export default function CalendarSection({ draft, patch }: SectionProps) {
  const { calendar } = draft;
  const change = (part: Partial<CalendarSettings>) =>
    patch({ calendar: { ...calendar, ...part } });

  const select = (
    label: string,
    key: 'shownFrom' | 'shownTo' | 'taskMinutes' | 'step',
    options: number[],
    name: (minutes: number) => string,
  ) => (
    <label>
      {label}
      <select
        value={calendar[key]}
        onChange={(event) => change({ [key]: Number(event.target.value) })}
      >
        {options.map((minutes) => (
          <option key={minutes} value={minutes}>
            {name(minutes)}
          </option>
        ))}
      </select>
    </label>
  );
  const time = (
    label: string,
    key: 'workFrom' | 'workTo' | 'breakFrom' | 'breakTo',
  ) => (
    <label>
      {label}
      <input
        type="time"
        value={calendar[key]}
        onChange={(event) => change({ [key]: event.target.value })}
      />
    </label>
  );
  const check = (
    label: string,
    key: 'work' | 'weekends' | 'weekNumbers' | 'overlaps' | 'completed',
  ) => (
    <Check
      checked={calendar[key]}
      onChange={(checked) => change({ [key]: checked })}
    >
      {label}
    </Check>
  );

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
        {select('Show hours from', 'shownFrom', FROM, hourLabel)}
        {select('Show hours to', 'shownTo', TO, hourLabel)}
        {select('A new task takes', 'taskMinutes', TASK_MINUTES, lengthLabel)}
        {select('Dragging moves by', 'step', STEPS, lengthLabel)}
      </div>
      <p className="muted">
        A task outside these hours makes the scale longer, so it stays visible.
      </p>
      <fieldset className="settings-checks">
        <legend>Show in the planner</legend>
        {check('Weekends without plans', 'weekends')}
        {check('Completed tasks', 'completed')}
        {check('Overlaps of tasks', 'overlaps')}
        {check('Week numbers', 'weekNumbers')}
        {check('Working hours', 'work')}
      </fieldset>
      {calendar.work && (
        <>
          <WeekdayPicker
            label="Working days"
            days={calendar.workDays}
            onChange={(workDays) => change({ workDays })}
          />
          <div className="form-pair">
            {time('Work from', 'workFrom')}
            {time('Work to', 'workTo')}
            {time('Break from, if any', 'breakFrom')}
            {time('Break to', 'breakTo')}
          </div>
        </>
      )}
      <p className="muted">
        Weeks start on Monday: tasks for a week are tied to it.
      </p>
    </>
  );
}
