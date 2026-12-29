// Quick entry: what the text says together with what was changed by hand under it
import {
  DEFAULT_MINUTES,
  isLatePlace,
  parseQuick,
  ruleLabel,
  type Deadline,
  type RepeatRule,
} from '@/entities/planner/index.ts';
import { newTaskLength, whenLabel } from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  dayAndMonthShort,
  daysBetween,
  isNight,
  isSame,
  mondayOf,
  timeLabel,
  weekdayName,
  weekdayOf,
} from '@/shared/lib/index.ts';

export interface Plan {
  date: string | null;
  time: string | null;
  week: string | null; // its Monday. Without a day and a week it is the inbox
}

// A value set by hand, and what the text said at that moment. The text wins it back only
// if it says something new, and only when asked.
interface Chosen<T> {
  value: T;
  said: T;
}
export interface ByHand {
  plan?: Chosen<Plan>;
  due?: Chosen<Deadline | null>;
}

// What the text says now, if it is news for the value set by hand
function newsFor<T>(chosen: Chosen<T> | undefined, said: T, isEmpty: boolean) {
  const isNews =
    chosen !== undefined &&
    !isEmpty &&
    !isSame(said, chosen.said) &&
    !isSame(said, chosen.value);
  return isNews ? said : null;
}

// A series on one weekday goes along when its first day moves, as in the form of a task.
function ruleOn(rule: RepeatRule, from: string | null, to: string | null) {
  const [weekday, ...others] = rule.days ?? [];
  return from && to && others.length === 0 && weekday === weekdayOf(from)
    ? { ...rule, days: [weekdayOf(to)] }
    : rule;
}

export function readEntry(text: string, today: string, byHand: ByHand = {}) {
  const { title, dir, rule: asked, ...found } = parseQuick(text, today);
  const said = {
    plan: {
      date: found.date,
      time: found.time,
      week: found.week ?? null,
    } satisfies Plan,
    // While the day goes on after midnight, “by fri 01:00” is the night after it. A date
    // chosen by hand is the one of the calendar.
    due: found.due
      ? {
          ...found.due,
          date: addDays(found.due.date, isNight(found.due.time) ? 1 : 0),
        }
      : null,
  };
  const chosen = byHand.plan?.value;
  // A series needs a day or a week to start from.
  const canChoose = !asked || Boolean(chosen?.date ?? chosen?.week);
  const plan = chosen && canChoose ? chosen : said.plan;
  const due = byHand.due ? byHand.due.value : said.due;
  const rule = asked && ruleOn(asked, said.plan.date, plan.date);
  const night = plan.date !== null && isNight(plan.time);
  const place = {
    date: plan.date,
    time: plan.time,
    ...(plan.week && { week: plan.week }),
    ...(night && { night }),
  };
  const length = newTaskLength(plan.time);
  return {
    task: { title, dir, ...place, ...length, ...(due && { due }) },
    rule,
    said,
    plan,
    due,
    news: {
      plan: canChoose
        ? newsFor(byHand.plan, said.plan, !said.plan.date && !said.plan.week)
        : null,
      due: newsFor(byHand.due, said.due, said.due === null),
    },
    isLate:
      due !== null &&
      isLatePlace({ due }, place, length.minutes ?? DEFAULT_MINUTES),
    when: [planLabel(plan), rule && ruleLabel(rule)].filter(Boolean).join(', '),
    target: targetOf(plan, today),
  };
}

// “Wed, 30 December, 19:00”, “Inbox”. After midnight the hour goes with its real date.
export function planLabel({ date, time, week }: Plan): string {
  const isAfter = date !== null && isNight(time);
  return [
    whenLabel({ date, time: null, ...(week && { week }) }),
    time &&
      `${isAfter ? `${dayAndMonth(addDays(date, 1))} · ` : ''}${timeLabel(time)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

// Named on the button, so that it is known where to look for the task afterwards
function targetOf({ date, week }: Plan, today: string): string {
  if (date === today) return 'Today';
  if (date) {
    const ahead = daysBetween(today, date);
    return ahead > 0 && ahead < 7 ? weekdayName(date) : dayAndMonthShort(date);
  }
  if (!week) return 'Inbox';
  return week === mondayOf(today) ? 'this week' : 'next week';
}
