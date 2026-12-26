// Habits: rules with the day they start on, pauses, marks made by hand and what the
// journals say. What comes from a journal is worked out each time and is never stored
// among the marks, so a workout that was moved or deleted takes its day along.
import {
  addDays,
  eachDay,
  indexBy,
  mondayOf,
  upsert,
  weekdayOf,
  weekOf,
} from '@/shared/lib/index.ts';
import { foodOn } from './food.ts';
import type {
  Habit,
  HabitBreak,
  HabitResult,
  HabitRule,
  HabitSource,
  Planner,
  WeekResult,
  Workout,
} from '../types.ts';

/* Rules */

export const habitStart = (habit: Habit) => habit.rules[0]?.from ?? '';

const lastRule = (habit: Habit, day: string) =>
  habit.rules.filter(({ from }) => from <= day).at(-1);

// A week has one rule for its days: that of its Monday, or the first one of a habit that
// began later in the week.
function weekRule(habit: Habit, day: string): HabitRule | undefined {
  const monday = mondayOf(day);
  const [first] = habit.rules;
  return (
    lastRule(habit, monday) ??
    (first && first.from <= addDays(monday, 6) ? first : undefined)
  );
}

// The rule that held on the day. A goal of the week never changes inside the week.
export function ruleOn(habit: Habit, day: string): HabitRule | undefined {
  const own = lastRule(habit, day);
  if (!own) return undefined;
  const week = weekRule(habit, day) ?? own;
  return own.perWeek === undefined && week.perWeek === undefined ? own : week;
}

export const isWeekly = (habit: Habit, day: string) =>
  weekRule(habit, day)?.perWeek !== undefined;

const covers = ({ from, to }: HabitBreak, day: string) =>
  from <= day && (to === null || day <= to);

const isOff = (habit: Habit, day: string) =>
  habit.breaks?.some((one) => covers(one, day)) ?? false;

export const isArchived = (habit: Habit, day: string) =>
  habit.breaks?.some((one) => one.kind === 'archive' && covers(one, day)) ??
  false;

// The habit has begun and is neither paused nor archived.
export const isActive = (habit: Habit, day: string) =>
  lastRule(habit, day) !== undefined && !isOff(habit, day);

// The break that lasts on the day, or else the nearest one ahead
export const breakOf = (habit: Habit, day: string): HabitBreak | undefined =>
  (habit.breaks ?? [])
    .filter(({ to }) => to === null || to >= day)
    .sort((a, b) => a.from.localeCompare(b.from))[0];

/* What the journals say */

const doneOn = indexBy<Workout>(({ done, date }) => (done ? date : null));

// The ids of the entries that count for a day. A weight has the day itself for an id.
export function factsOn(
  planner: Planner,
  source: HabitSource,
  day: string,
): string[] {
  switch (source) {
    case 'gym':
      return doneOn(planner.workouts, day).map(({ id }) => id);
    case 'weight':
      return planner.weights[day] === undefined ? [] : [day];
    case 'nutrition':
      return foodOn(planner, day).map(({ id }) => id);
    case 'manual':
      return [];
  }
}

export function habitFacts(
  planner: Planner,
  habit: Habit,
  day: string,
): string[] {
  const rule = ruleOn(habit, day);
  return rule && !isOff(habit, day) ? factsOn(planner, rule.source, day) : [];
}

function journalDays(planner: Planner, source: HabitSource): string[] {
  switch (source) {
    case 'gym':
      return planner.workouts.filter((w) => w.done).map(({ date }) => date);
    case 'weight':
      return Object.keys(planner.weights);
    case 'nutrition':
      return planner.foodLogs.map(({ day }) => day);
    case 'manual':
      return [];
  }
}

// Every day that has a mark or an entry of its journal, once
export function habitDates(planner: Planner, habit: Habit): string[] {
  const days = new Set(
    Object.keys(planner.marks).filter((day) => markOf(planner, habit, day) > 0),
  );
  for (const source of new Set(habit.rules.map((rule) => rule.source)))
    for (const day of journalDays(planner, source))
      if (ruleOn(habit, day)?.source === source && !isOff(habit, day))
        days.add(day);
  return [...days].sort();
}

/* A day */

// What was marked by hand
export const markOf = (planner: Planner, habit: Habit, day: string) =>
  planner.marks[day]?.[habit.id] ?? 0;

// A day before the start is counted by the first rule.
const countRule = (habit: Habit, day: string) =>
  ruleOn(habit, day) ?? habit.rules[0];

export const habitTarget = (habit: Habit, day: string) =>
  countRule(habit, day)?.target ?? 1;

// What the day came to, by hand and by the journal. With a journal it is one at most:
// a mark next to a workout does not make two.
export function habitAmount(
  planner: Planner,
  habit: Habit,
  day: string,
): number {
  const mark = markOf(planner, habit, day);
  if ((countRule(habit, day)?.source ?? 'manual') === 'manual') return mark;
  const facts = habitFacts(planner, habit, day).length;
  return Math.min(1, Math.max(mark, facts));
}

export const isHabitDone = (planner: Planner, habit: Habit, day: string) =>
  habitAmount(planner, habit, day) >= habitTarget(habit, day);

export const habitShare = (planner: Planner, habit: Habit, day: string) =>
  Math.min(habitAmount(planner, habit, day) / habitTarget(habit, day), 1);

// A habit of any days of the week that was planned for this one
export const isAssigned = (planner: Planner, habit: Habit, day: string) =>
  planner.habitDays[day]?.[habit.id] === true &&
  isWeekly(habit, day) &&
  isActive(habit, day);

// The day asks for it: by the weekdays, or because it was planned for the day.
export function isPlanned(planner: Planner, habit: Habit, day: string) {
  const rule = ruleOn(habit, day);
  if (!rule || isOff(habit, day)) return false;
  return rule.perWeek === undefined
    ? rule.days.includes(weekdayOf(day))
    : isAssigned(planner, habit, day);
}

export const habitsOn = (planner: Planner, day: string) =>
  planner.habits.filter((habit) => isPlanned(planner, habit, day));

export const weeklyHabitsOn = (planner: Planner, day: string) =>
  planner.habits.filter(
    (habit) => isWeekly(habit, day) && isActive(habit, day),
  );

/* A week */

export interface HabitWeek {
  monday: string;
  usual: number; // the goal of a whole week
  goal: number | null; // null: not a single day of the week was free for it
  offer: number | null; // a smaller goal to agree to: the week has fewer days than that
  done: number; // may be more than the goal
  left: number; // days still to do
  daysLeft: number; // days that can still be done, today too
}

// null: in this week the habit has set days
export function habitWeek(
  planner: Planner,
  habit: Habit,
  day: string,
  today: string,
): HabitWeek | null {
  const usual = weekRule(habit, day)?.perWeek;
  if (usual === undefined) return null;
  const monday = mondayOf(day);
  const open = weekOf(day).filter((date) => isActive(habit, date));
  const isDone = (date: string) => isHabitDone(planner, habit, date);
  const done = open.filter((date) => date <= today && isDone(date)).length;
  const isShort = open.length > 0 && open.length < usual;
  const chosen = isShort ? habit.weekGoals?.[monday] : undefined;
  const goal = open.length === 0 ? null : (chosen ?? usual);
  return {
    monday,
    usual,
    goal,
    offer: isShort && chosen === undefined ? open.length : null,
    done,
    left: Math.max(0, (goal ?? 0) - done),
    daysLeft: open.filter((date) => date >= today && !isDone(date)).length,
  };
}

// The weeks that a start or a break has made too short for the usual goal, and for which
// nothing has been agreed yet
export function shortWeeks(
  planner: Planner,
  habit: Habit,
  today: string,
): HabitWeek[] {
  const edges = [
    habitStart(habit),
    ...(habit.breaks ?? []).flatMap(({ from, to }) =>
      to === null ? from : [from, to, addDays(to, 1)],
    ),
  ].map(mondayOf);
  return [...new Set(edges)].sort().flatMap((monday) => {
    const week = habitWeek(planner, habit, monday, today);
    return week && week.offer !== null ? week : [];
  });
}

// The days of one habit in a week. Of set days only those up to `today` count. null: the
// week asked for nothing.
export function habitResult(
  planner: Planner,
  habit: Habit,
  monday: string,
  today: string,
): HabitResult | null {
  const { id, name } = habit;
  const week = habitWeek(planner, habit, monday, today);
  if (week)
    return week.goal === null
      ? null
      : { id, name, done: week.done, total: week.goal, weekly: true };
  const days = weekOf(monday).filter(
    (day) => day <= today && isPlanned(planner, habit, day),
  );
  const done = days.filter((day) => isHabitDone(planner, habit, day)).length;
  return days.length > 0 ? { id, name, done, total: days.length } : null;
}

export const habitsOfWeek = (
  planner: Planner,
  monday: string,
  today: string,
): HabitResult[] =>
  planner.habits.flatMap(
    (habit) => habitResult(planner, habit, monday, today) ?? [],
  );

// Extra days of one week or of one habit do not make up for those missing elsewhere.
export const weeklyTotal = (results: readonly HabitResult[]) =>
  results
    .filter(({ weekly }) => weekly)
    .reduce(
      (sum, { done, total }) => ({
        done: sum.done + Math.min(done, total),
        total: sum.total + total,
      }),
      { done: 0, total: 0 },
    );

// The shares of the habits with set days
export function fixedTotal(planner: Planner, days: readonly string[]) {
  const shares = days.flatMap((day) =>
    habitsOn(planner, day)
      .filter((habit) => !isWeekly(habit, day))
      .map((habit) => habitShare(planner, habit, day)),
  );
  return {
    done: shares.reduce((sum, share) => sum + share, 0),
    total: shares.length,
  };
}

// What a week came to for the review
export function habitResults(
  planner: Planner,
  monday: string,
  today: string,
): Required<Pick<WeekResult, 'habits' | 'weekly' | 'each'>> {
  const each = habitsOfWeek(planner, monday, today);
  return {
    habits: fixedTotal(
      planner,
      weekOf(monday).filter((day) => day <= today),
    ),
    weekly: weeklyTotal(each),
    each,
  };
}

/* A longer period */

export interface HabitPeriod {
  days: number; // done, whatever the rule was
  fixed: { done: number; total: number }; // set days, one done in part adds its share
  // Whole weeks of the calendar that are over. Those without a free day are left out.
  weekly: { done: number; total: number; weeks: number };
  current: HabitWeek | null; // the week that goes on, if the period has a day of it
}

export function habitPeriod(
  planner: Planner,
  habit: Habit,
  range: { from: string; to: string },
  today: string,
): HabitPeriod {
  const { from } = range;
  const to = range.to < today ? range.to : today;
  const days = eachDay({ from, to });
  const thisWeek = mondayOf(today);
  const fixed = days.filter(
    (day) => !isWeekly(habit, day) && isPlanned(planner, habit, day),
  );
  const weeks = [...new Set(days.map(mondayOf))]
    .filter(
      (monday) =>
        monday >= from && addDays(monday, 6) <= to && monday < thisWeek,
    )
    .flatMap((monday) => {
      const week = habitWeek(planner, habit, monday, today);
      return week && week.goal !== null ? { ...week, goal: week.goal } : [];
    });
  const now = to >= thisWeek ? habitWeek(planner, habit, today, today) : null;
  return {
    days: days.filter((day) => isHabitDone(planner, habit, day)).length,
    fixed: {
      done: fixed.reduce(
        (sum, day) => sum + habitShare(planner, habit, day),
        0,
      ),
      total: fixed.length,
    },
    weekly: {
      done: weeks.reduce(
        (sum, { done, goal }) => sum + Math.min(done, goal),
        0,
      ),
      total: weeks.reduce((sum, { goal }) => sum + goal, 0),
      weeks: weeks.length,
    },
    current: now?.goal === null ? null : now,
  };
}

/* Changes */

const changeHabit = (
  planner: Planner,
  id: string,
  change: (habit: Habit) => Habit,
): Planner => ({
  ...planner,
  habits: planner.habits.map((habit) =>
    habit.id === id ? change(habit) : habit,
  ),
});

// Marked a day before the habit began: the habit counts from that day.
const startedBy = (habit: Habit, day: string): Habit =>
  day < habitStart(habit)
    ? {
        ...habit,
        rules: habit.rules.map((rule, i) =>
          i === 0 ? { ...rule, from: day } : rule,
        ),
      }
    : habit;

export const setMark = (
  planner: Planner,
  { id }: Pick<Habit, 'id'>,
  day: string,
  value: number,
): Planner => ({
  ...changeHabit(planner, id, (habit) => startedBy(habit, day)),
  marks: {
    ...planner.marks,
    [day]: { ...planner.marks[day], [id]: Math.max(0, value) },
  },
});

// Plans a habit of any days for one of them, or takes that back. What was done on the
// day is kept apart and stays.
export function assignHabit(
  planner: Planner,
  id: string,
  day: string,
  isOn: boolean,
): Planner {
  const others = { ...planner.habitDays[day] };
  delete others[id];
  const habitDays = {
    ...planner.habitDays,
    [day]: isOn ? { ...others, [id]: true } : others,
  };
  if (Object.keys(habitDays[day] ?? {}).length === 0) delete habitDays[day];
  return { ...planner, habitDays };
}

export const saveHabit = (planner: Planner, habit: Habit): Planner => ({
  ...planner,
  habits: upsert(planner.habits, habit),
});

export const removeHabit = (planner: Planner, id: string): Planner => ({
  ...planner,
  habits: planner.habits.filter((habit) => habit.id !== id),
});

// A journal answers yes or no, so there is nothing to count within a day.
export const tidyRule = (rule: HabitRule): HabitRule => ({
  ...rule,
  ...(rule.perWeek !== undefined && { days: [] }),
  ...(rule.source !== 'manual' && { target: 1, unit: null }),
});

// Holds from its day on. Rules that were to start later give way to it.
export const withRule = (habit: Habit, rule: HabitRule): Habit => ({
  ...habit,
  rules: [
    ...habit.rules.filter(({ from }) => from < rule.from),
    tidyRule(rule),
  ],
});

export interface RuleStarts {
  now: string; // today or, with a goal of the week, the Monday of this one
  next: string; // the next Monday
  weekly: boolean;
}

// The days a change may hold from. The days before them keep the rule they had.
export function ruleStarts(
  habit: Habit,
  perWeek: number | undefined,
  today: string,
): RuleStarts {
  const start = habitStart(habit);
  const weekly =
    perWeek !== undefined ||
    isWeekly(habit, today) ||
    habit.rules.at(-1)?.perWeek !== undefined;
  const notBefore = (day: string) => (day < start ? start : day);
  return {
    now: notBefore(weekly ? mondayOf(today) : today),
    next: notBefore(addDays(mondayOf(today), 7)),
    weekly,
  };
}

// The habit is marked by a journal from this day on. The days before it stay as they are.
export function linkHabit(
  habit: Habit,
  source: HabitSource,
  day: string,
): Habit {
  const start = habitStart(habit);
  const from = isWeekly(habit, day) ? mondayOf(day) : day;
  const first = from < start ? start : from;
  const own = ruleOn(habit, first);
  const linked = (rule: HabitRule) => tidyRule({ ...rule, source });
  return {
    ...answered(habit),
    rules: [
      ...habit.rules.filter((rule) => rule.from < first),
      ...(own ? [linked({ ...own, from: first })] : []),
      ...habit.rules.filter((rule) => rule.from > first).map(linked),
    ],
  };
}

// The question about the workouts is answered.
export function answered(habit: Habit): Habit {
  const kept = { ...habit };
  delete kept.suggest;
  return kept;
}

export const addBreak = (habit: Habit, added: HabitBreak): Habit => ({
  ...habit,
  breaks: [...(habit.breaks ?? []), added].sort((a, b) =>
    a.from.localeCompare(b.from),
  ),
});

// Ends a break on the day before. One that has not begun by then is gone.
export const endBreak = (
  habit: Habit,
  { kind, from }: HabitBreak,
  day: string,
): Habit => ({
  ...habit,
  breaks: (habit.breaks ?? []).flatMap((one) => {
    if (one.kind !== kind || one.from !== from) return one;
    return from >= day ? [] : { ...one, to: addDays(day, -1) };
  }),
});

export const setWeekGoals = (
  habit: Habit,
  goals: Record<string, number>,
): Habit =>
  Object.keys(goals).length === 0
    ? habit
    : { ...habit, weekGoals: { ...habit.weekGoals, ...goals } };

// As if it began on the day, with the rule it has now
export function restartHabit(habit: Habit, day: string): Habit {
  const next = {
    ...habit,
    rules: habit.rules.slice(-1).map((rule) => ({ ...rule, from: day })),
  };
  delete next.breaks;
  delete next.weekGoals;
  return next;
}
