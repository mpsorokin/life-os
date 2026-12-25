// Repeating tasks. A repeat holds a rule, its occurrences are worked out on the
// fly and have stable ids: “repeat@day”. A changed occurrence is stored among
// the tasks under the same id and takes the place of the computed one.
import {
  addDays,
  counted,
  dateInMonth,
  daysBetween,
  fromDay,
  indexBy,
  mondayOf,
  WEEKDAY_LABELS,
  weekdayOf,
} from '@/shared/lib/index.ts';
import type { Planner, Repeat, RepeatRule, Task } from '../types.ts';

export const MAX_EVERY = 12;

const occurrenceId = (repeat: string, day: string) => `${repeat}@${day}`;

function splitId(id: string): { repeat: string; day: string } | null {
  const at = id.lastIndexOf('@');
  return at < 0 ? null : { repeat: id.slice(0, at), day: id.slice(at + 1) };
}

export const isOccurrence = (task: Task) => splitId(task.id) !== null;

// The day the rule gives to an occurrence, wherever it was moved since
export const occurrenceDay = (id: string) => splitId(id)?.day ?? null;

// The repeat a task belongs to
export function repeatOf(planner: Planner, id: string | undefined) {
  const parts = id ? splitId(id) : null;
  return parts
    ? planner.repeats.find((repeat) => repeat.id === parts.repeat)
    : undefined;
}

function matches({ rule, start }: Repeat, day: string): boolean {
  if (rule.unit === 'day') return daysBetween(start, day) % rule.every === 0;
  if (rule.unit === 'week')
    return (
      (rule.days ?? [weekdayOf(start)]).includes(weekdayOf(day)) &&
      (daysBetween(mondayOf(start), mondayOf(day)) / 7) % rule.every === 0
    );
  const from = fromDay(start);
  const to = fromDay(day);
  const months =
    (to.getFullYear() - from.getFullYear()) * 12 +
    to.getMonth() -
    from.getMonth();
  const step = rule.unit === 'year' ? 12 : 1;
  return (
    months % (rule.every * step) === 0 &&
    day === dateInMonth(day, rule.monthDay ?? from.getDate())
  );
}

export const fallsOn = (repeat: Repeat, day: string) =>
  day >= repeat.start &&
  (repeat.until === null || day <= repeat.until) &&
  !repeat.skip.includes(day) &&
  matches(repeat, day);

const occurrence = (repeat: Repeat, day: string): Task => ({
  ...repeat.task,
  id: occurrenceId(repeat.id, day),
  date: repeat.weekly ? null : day,
  done: false,
  ...(repeat.weekly && { week: day }),
  ...(repeat.due && {
    due: { date: addDays(day, repeat.due.after), time: repeat.due.time },
  }),
});

const withId = indexBy<Task>((task) => task.id);

const isStored = (planner: Planner, id: string) =>
  withId(planner.tasks, id).length > 0;

// Occurrences of one day that are not stored. For weekly tasks it is a Monday.
export const occurrencesOn = (planner: Planner, day: string, weekly = false) =>
  planner.repeats
    .filter((repeat) => repeat.weekly === weekly && fallsOn(repeat, day))
    .map((repeat) => occurrence(repeat, day))
    .filter((task) => !isStored(planner, task.id));

// Occurrences with a deadline on the given day that are not stored
export const occurrencesDue = (planner: Planner, day: string) =>
  planner.repeats.flatMap((repeat) => {
    if (!repeat.due) return [];
    const origin = addDays(day, -repeat.due.after);
    const task = occurrence(repeat, origin);
    return fallsOn(repeat, origin) && !isStored(planner, task.id) ? [task] : [];
  });

// A stored task or an occurrence that is not stored yet
export function findTask(planner: Planner, id: string): Task | undefined {
  const [stored] = withId(planner.tasks, id);
  if (stored) return stored;
  const day = splitId(id)?.day;
  const repeat = repeatOf(planner, id);
  return repeat && day && fallsOn(repeat, day)
    ? occurrence(repeat, day)
    : undefined;
}

const UNIT_DAYS = { day: 1, week: 7, month: 31, year: 366 };

// Looks a few periods ahead: nearer occurrences may be skipped or stored.
function firstDay(
  repeat: Repeat,
  from: string,
  fits: (day: string) => boolean = () => true,
): string | null {
  let day = from > repeat.start ? from : repeat.start;
  const { unit, every } = repeat.rule;
  const ahead = addDays(day, UNIT_DAYS[unit] * every * 5);
  const last = repeat.until && repeat.until < ahead ? repeat.until : ahead;
  for (; day <= last; day = addDays(day, 1))
    if (fallsOn(repeat, day) && fits(day)) return day;
  return null;
}

// The nearest occurrence of each repeat, unless an open one is already stored
export const nextOccurrences = (planner: Planner, today: string) =>
  planner.repeats.flatMap((repeat) => {
    const from = repeat.weekly ? mondayOf(today) : today;
    const waits = planner.tasks.some((task) => {
      const parts = splitId(task.id);
      return !task.done && parts?.repeat === repeat.id && parts.day >= from;
    });
    if (waits) return [];
    const day = firstDay(
      repeat,
      from,
      (d) => !isStored(planner, occurrenceId(repeat.id, d)),
    );
    return day ? [occurrence(repeat, day)] : [];
  });

// Leaves a gap in the rule in place of a removed occurrence
export function skipOccurrence(planner: Planner, id: string): Planner {
  const parts = splitId(id);
  if (!parts || !repeatOf(planner, id)) return planner;
  return {
    ...planner,
    repeats: planner.repeats.map((repeat) =>
      repeat.id === parts.repeat && !repeat.skip.includes(parts.day)
        ? { ...repeat, skip: [...repeat.skip, parts.day] }
        : repeat,
    ),
  };
}

// Removes an occurrence and all later ones. Done ones stay as history.
export function endRepeat(planner: Planner, id: string): Planner {
  const parts = splitId(id);
  if (!parts) return planner;
  const isLater = (task: Task) => {
    const other = splitId(task.id);
    return other?.repeat === parts.repeat && other.day >= parts.day;
  };
  return {
    ...planner,
    tasks: planner.tasks.filter((task) => task.done || !isLater(task)),
    repeats: planner.repeats.flatMap((repeat) => {
      if (repeat.id !== parts.repeat) return [repeat];
      return parts.day <= repeat.start
        ? []
        : [{ ...repeat, until: addDays(parts.day, -1) }];
    }),
  };
}

// Fills in what the rule takes from its first day
function completeRule(rule: RepeatRule, start: string, weekly: boolean) {
  const { unit, every, days, monthDay } = rule;
  if (unit === 'day') return { unit, every };
  if (unit === 'week')
    return {
      unit,
      every,
      days: weekly || !days?.length ? [weekdayOf(start)] : days,
    };
  // Changed in February, a task of the 31st still comes on 31 March.
  const kept = monthDay && dateInMonth(start, monthDay) === start;
  return {
    unit,
    every,
    monthDay: kept ? monthDay : fromDay(start).getDate(),
  };
}

// Makes a task repeat. An occurrence of another repeat takes over from its day
// on: the past keeps the old rule. Without a rule the task stays alone.
export function repeatTask(
  planner: Planner,
  task: Task,
  rule: RepeatRule | null,
  until: string | null,
  id: string,
): Planner {
  const old = splitId(task.id);
  const ended = endRepeat(planner, task.id);
  const others = ended.tasks.filter((other) => other.id !== task.id);
  const start = task.date ?? task.week;
  const { title, time, night, minutes, dir, project, training, due } = task;
  const repeat: Repeat | null =
    rule && start
      ? {
          id,
          rule: completeRule(rule, start, !task.date),
          start,
          until,
          // What is already done ahead of time does not come again.
          skip: others.flatMap((other) => {
            const parts = splitId(other.id);
            return old && parts?.repeat === old.repeat && parts.day > start
              ? [parts.day]
              : [];
          }),
          weekly: !task.date,
          ...(due && {
            due: { after: daysBetween(start, due.date), time: due.time },
          }),
          task: { title, time, night, minutes, dir, project, training },
        }
      : null;
  const day = repeat && firstDay(repeat, repeat.start);
  const { done, doing, column, main, step, goal, origin } = task;
  const first: Task =
    repeat && day
      ? {
          ...occurrence(repeat, day),
          ...{ done, doing, column, main, step, goal },
          ...(origin && { origin }),
        }
      : { ...task, id };
  // An occurrence is stored only if it holds something the rule does not know.
  const stored =
    !day || done || doing || column || main || step || goal || origin;
  return {
    ...ended,
    tasks: stored
      ? [
          ...others.map((other) =>
            main && other.main && other.date === first.date
              ? { ...other, main: false }
              : other,
          ),
          first,
        ]
      : others,
    repeats: repeat && day ? [...ended.repeats, repeat] : ended.repeats,
    time: ended.time.map((entry) =>
      entry.task === task.id ? { ...entry, task: first.id } : entry,
    ),
    workouts: ended.workouts.map((workout) =>
      workout.taskId === task.id ? { ...workout, taskId: first.id } : workout,
    ),
    priorities: Object.fromEntries(
      Object.entries(ended.priorities).map(([monday, ids]) => [
        monday,
        ids.map((other) => (other === task.id ? first.id : other)),
      ]),
    ),
  };
}

// “every day”, “every 2 weeks: Mon, Wed”
export function ruleLabel({ unit, every, days }: RepeatRule): string {
  const label = `every ${every === 1 ? unit : counted(every, unit)}`;
  const names =
    unit === 'week' && days?.map((day) => WEEKDAY_LABELS[day - 1]).join(', ');
  return names ? `${label}: ${names}` : label;
}
