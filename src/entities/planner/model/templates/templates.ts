// The library of templates. Changing one touches nothing that was made from it.
import {
  DAY,
  timeLabel,
  toMinutes,
  toTime,
  upsert,
} from '@/shared/lib/index.ts';
import { tasksOn } from '../planner.ts';
import { eventDay, eventSpan } from '../tasks/events.ts';
import { repeatOf } from '../tasks/repeats.ts';
import { lengthLabel, minutesOf, spanOf } from '../tasks/schedule.ts';
import type {
  CalendarEvent,
  DayTemplate,
  Planner,
  Task,
  Template,
  TemplateItem,
  WeekTemplate,
} from '../types.ts';

export const dayTemplates = (planner: Planner) =>
  planner.templates.filter((t): t is DayTemplate => t.kind === 'day');

export const weekTemplates = (planner: Planner) =>
  planner.templates.filter((t): t is WeekTemplate => t.kind === 'week');

export const findDayTemplate = (planner: Planner, id: string | null) =>
  dayTemplates(planner).find((template) => template.id === id);

export const saveTemplate = (
  planner: Planner,
  template: Template,
): Planner => ({
  ...planner,
  templates: upsert(planner.templates, template),
});

// Weeks let go of a deleted day. What was made from it stays in the plan.
export const removeTemplate = (planner: Planner, id: string): Planner => ({
  ...planner,
  templates: planner.templates
    .filter((template) => template.id !== id)
    .map((template) =>
      template.kind === 'week' && template.days.includes(id)
        ? {
            ...template,
            days: template.days.map((day) => (day === id ? null : day)),
          }
        : template,
    ),
});

export function copyTemplate(
  planner: Planner,
  id: string,
  newId: () => string,
): Planner {
  const known = planner.templates.find((template) => template.id === id);
  if (!known) return planner;
  const own = {
    id: newId(),
    name: `${known.name} (copy)`,
    archived: undefined,
  };
  return saveTemplate(
    planner,
    known.kind === 'day'
      ? {
          ...known,
          ...own,
          items: known.items.map((item) => ({ ...item, id: newId() })),
        }
      : {
          ...known,
          ...own,
          results: known.results.map((r) => ({ ...r, id: newId() })),
        },
  );
}

export const archiveTemplate = (
  planner: Planner,
  id: string,
  archived: boolean,
): Planner => ({
  ...planner,
  templates: planner.templates.map((template) =>
    template.id === id
      ? { ...template, archived: archived || undefined }
      : template,
  ),
});

export const templateMinutes = ({ items }: DayTemplate) =>
  items.reduce((sum, { minutes }) => sum + minutes, 0);

/* Time in a template */

// Until this hour a time may mean the night after the day
export const MORNING = 6 * 60;

// A time of a template on a day that starts at some minute. A small hour before the
// start is the night after the day.
export function minuteOn(time: string, start: number): number {
  const minute = toMinutes(time);
  return minute < start && minute < MORNING ? minute + DAY : minute;
}

// “12:30”, “4 h after the start”
export function whenOfItem({ when, repeat }: TemplateItem): string {
  if (repeat) return 'when its series comes';
  if (when.kind === 'clock') return timeLabel(when.time);
  const after = (what: string, minutes: number) =>
    minutes === 0
      ? `right after ${what}`
      : `${lengthLabel(minutes)} after ${what}`;
  if (when.kind === 'start')
    return when.after === 0 ? 'at the start' : after('the start', when.after);
  return when.kind === 'previous'
    ? after('the previous one', when.after)
    : 'any time';
}

/* What cannot come true */

// Contradictions of a template, by the id of an item
export function templateProblems(
  planner: Planner,
  { items }: Pick<DayTemplate, 'items'>,
): Map<string, string[]> {
  const problems = new Map<string, string[]>();
  const add = (id: string, text: string) =>
    problems.set(id, [...(problems.get(id) ?? []), text]);
  for (const item of items) {
    const { id, when, from, to, minutes, split, repeat } = item;
    if (repeat) {
      if (!planner.repeats.some((other) => other.id === repeat))
        add(id, 'Its repeating task is gone, so nothing will come.');
      continue;
    }
    const first = from ? toMinutes(from) : 0;
    const last = to ? minuteOn(to, first) : null;
    if (last !== null && last <= first)
      add(id, 'It has to be over after it may start.');
    else if (last !== null && !split && last - first < minutes)
      add(
        id,
        `It takes ${lengthLabel(minutes)}, but only ${lengthLabel(last - first)} are allowed.`,
      );
    if (when.kind === 'clock') {
      const start = minuteOn(when.time, first);
      if ((from && start < first) || (last !== null && start + minutes > last))
        add(id, 'Its hour is outside the allowed time.');
    }
  }
  // Two that stand on the same clock and overlap whenever the day starts
  for (const kind of ['clock', 'start'] as const) {
    const placed = items.flatMap((item) => {
      const { when, repeat, minutes } = item;
      if (repeat || when.kind !== kind || minutes === 0) return [];
      const start = when.kind === 'clock' ? toMinutes(when.time) : when.after;
      return [{ item, start, end: start + minutes }];
    });
    placed.sort((a, b) => a.start - b.start);
    placed.forEach((one, i) => {
      for (const other of placed.slice(i + 1))
        if (other.start < one.end)
          add(
            other.item.id,
            `Overlaps with “${one.item.title}” by ${lengthLabel(Math.min(one.end, other.end) - other.start)}.`,
          );
    });
  }
  const total = items.reduce((sum, { minutes }) => sum + minutes, 0);
  const last = items.at(-1);
  if (last && total > DAY)
    add(last.id, `All of it takes ${lengthLabel(total)}, more than a day has.`);
  return problems;
}

/* A day as a template */

// What stands in a day, to choose from
export interface DayPart {
  id: string;
  title: string;
  start: number | null; // minutes from midnight
  minutes: number;
  repeat: string | null; // the repeating task it comes from
  source: Task | CalendarEvent;
  kind: TemplateItem['kind'];
}

export const partsOfDay = (planner: Planner, day: string): DayPart[] =>
  [
    ...tasksOn(planner, day).map((task): DayPart => ({
      id: task.id,
      title: task.title,
      start: spanOf(task)?.start ?? null,
      minutes: minutesOf(task),
      repeat: repeatOf(planner, task.id)?.id ?? null,
      source: task,
      kind: 'task',
    })),
    ...planner.events
      .filter((event) => eventDay(event) === day)
      .map((event): DayPart => {
        const { start, end } = eventSpan(event, day);
        return {
          id: event.id,
          title: event.title,
          start,
          minutes: end - start,
          repeat: null,
          source: event,
          kind: event.kind,
        };
      }),
  ].sort((a, b) => (a.start ?? 2 * DAY) - (b.start ?? 2 * DAY));

// Only what the plan was goes in: not what was done, tracked or billed. With `start`
// the hours are counted from it, or else they stay as on the clock.
export const itemsFrom = (
  parts: (DayPart & { follow: boolean })[],
  start: number | null,
  newId: () => string,
): TemplateItem[] =>
  parts.map(({ title, kind, minutes, source, repeat, follow, ...part }) => ({
    id: newId(),
    kind,
    title,
    minutes,
    dir: source.dir,
    ...(source.project && { project: source.project }),
    ...('main' in source && source.main && { main: true }),
    ...(repeat && follow && { repeat }),
    when:
      part.start === null
        ? { kind: 'free' }
        : start === null
          ? { kind: 'clock', time: toTime(part.start) }
          : { kind: 'start', after: Math.max(0, part.start - start) },
  }));
