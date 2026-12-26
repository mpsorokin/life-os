// What there is to remind of and when. Nothing of it is stored: it is worked out from
// the plan, so a task that was moved, done or deleted takes its reminder along.
import { EVENING, offerFor, type Answer } from '@/app/reviewOffer.ts';
import {
  quietEnd,
  type NotificationSettings,
  type ReminderKind,
} from '@/entities/account/index.ts';
import {
  deadlinesUntil,
  dueLabel,
  eventLabel,
  habitWeek,
  isActive,
  isHabitDone,
  isPlanned,
  lengthLabel,
  MINUTE,
  startOn,
  taskSlot,
  taskStart,
  tasksOn,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  DAY,
  dayWindow,
  isNight,
  minuteOf,
  momentAt,
  planDay,
  toDay,
  toMinutes,
  weekLabel,
} from '@/shared/lib/index.ts';

export type Opened = { kind: 'task' | 'event'; id: string };

export interface Alert {
  id: string; // with the moment it is about, so a moved one reminds again
  kind: ReminderKind;
  at: number;
  until: number; // from then on it is too late to be of use
  title: string;
  text: string;
  path: string; // the page to open
  opens?: Opened; // the form to open on it
  // The page shows it in its own way: only a hidden page needs a notification
  isShown?: boolean;
}

const LATE = 10 * MINUTE; // for what is over at once
const KEPT = 12 * 60 * MINUTE; // a reminder has no end of its own

const inTime = (start: number, now: number) =>
  start > now
    ? `in ${lengthLabel(Math.ceil((start - now) / MINUTE))}`
    : 'has started';

// Everything around now, earliest first. Nothing for the made-up example.
export function alertsOf(
  planner: Planner,
  settings: NotificationSettings,
  answer: Answer, // to the offer of a weekly review
  now: number,
): Alert[] {
  if (planner.example || !settings.on) return [];
  const today = planDay(now);
  const date = toDay(now);
  const before = settings.before * MINUTE;
  const near = [-1, 0, 1].map((ahead) => addDays(today, ahead));
  const alerts: Alert[] = [];

  if (settings.events)
    for (const event of planner.events) {
      if (event.kind === 'block') continue;
      if (event.date < addDays(date, -1) || event.date > addDays(date, 1))
        continue;
      const start = momentAt(event.date, toMinutes(event.time));
      const isMark = event.kind === 'reminder';
      const at = isMark ? start : start - before;
      alerts.push({
        id: `event:${event.id}:${start}`,
        kind: 'events',
        at,
        until: isMark ? start + KEPT : Math.max(start, at + LATE),
        title: event.title,
        text: [eventLabel(event, date), !isMark && inTime(start, now)]
          .filter(Boolean)
          .join(', '),
        path: pathTo.day(planDay(start), today),
        opens: { kind: 'event', id: event.id },
      });
    }

  if (settings.tasks)
    for (const task of near.flatMap((day) => tasksOn(planner, day))) {
      const [slot] = task.done ? [] : taskSlot(task);
      if (!slot || !task.date || !task.time) continue;
      const { time, night } = task;
      alerts.push({
        id: `task:${task.id}:${slot.start}`,
        kind: 'tasks',
        at: slot.start - before,
        until: slot.end,
        title: task.title,
        text: `${startOn(task.date, taskStart({ time, night }))}, ${inTime(slot.start, now)}`,
        path: pathTo.day(task.date, today),
        opens: { kind: 'task', id: task.id },
      });
    }

  if (settings.deadlines)
    for (const task of deadlinesUntil(planner, date, addDays(date, 2))) {
      if (!task.due) continue;
      const { due } = task;
      const end = momentAt(due.date, due.time ? toMinutes(due.time) : DAY);
      alerts.push({
        id: `due:${task.id}:${end}`,
        kind: 'deadlines',
        at: due.time
          ? end - settings.dueBefore * MINUTE
          : momentAt(due.date, toMinutes(settings.dueAt)),
        until: end,
        title: task.title,
        text: `Deadline ${dueLabel(due)}`,
        path: task.date ? pathTo.day(task.date, today) : PATHS.today,
        opens: { kind: 'task', id: task.id },
      });
    }

  if (settings.habits)
    for (const habit of planner.habits) {
      const { remind } = habit;
      if (!remind || !isActive(habit, today)) continue;
      if (isHabitDone(planner, habit, today)) continue;
      // One of any days waits every day until the goal of the week is reached.
      const week = habitWeek(planner, habit, today, today);
      if (week ? week.left === 0 : !isPlanned(planner, habit, today)) continue;
      const at = momentAt(
        today,
        toMinutes(remind) + (isNight(remind) ? DAY : 0),
      );
      alerts.push({
        id: `habit:${habit.id}:${at}`,
        kind: 'habits',
        at,
        until: momentAt(today, dayWindow().end),
        title: habit.name,
        text: week
          ? `${week.done} of ${counted(week.goal ?? 0, 'day')} this week`
          : 'Not done yet today',
        path: PATHS.today,
      });
    }

  const offer =
    settings.review && offerFor(planner, answer, today, minuteOf(now));
  if (offer)
    alerts.push({
      id: `review:${offer.monday}`,
      kind: 'review',
      at: momentAt(addDays(offer.monday, 6), EVENING),
      until: momentAt(addDays(offer.monday, 7), DAY),
      title: 'Weekly review',
      text: `Look back at ${weekLabel(offer.monday)} and plan the next week`,
      path: pathTo.review(offer.monday),
      isShown: true,
    });

  return alerts.sort((a, b) => a.at - b.at);
}

// Those to deliver now. In quiet hours there are none. What fell into them is
// dropped or waits for the end, and what is too late by then is dropped as well.
export function dueAlerts(
  alerts: Alert[],
  settings: NotificationSettings,
  isDelivered: (id: string) => boolean,
  now: number,
): Alert[] {
  if (quietEnd(settings, now) !== null) return [];
  return alerts.filter(
    ({ id, at, until }) =>
      at <= now &&
      now < until &&
      !isDelivered(id) &&
      (settings.quietMode === 'later' || quietEnd(settings, at) === null),
  );
}

// What the system shows: on a locked screen anyone can read it
const HIDDEN: Record<ReminderKind, string> = {
  events: 'An event is coming up',
  tasks: 'A task is coming up',
  deadlines: 'A deadline is coming up',
  habits: 'A habit is waiting',
  focus: 'The focus timer has ended',
  review: 'The week can be reviewed',
};

export const wordsOf = (
  { kind, title, text }: Alert,
  { hideText }: NotificationSettings,
) => (hideText ? { title: 'Planner', text: HIDDEN[kind] } : { title, text });

/* The address of a form: ?open=task:id on the page where the entry stands */

export const OPEN = 'open';

export const addressOf = ({ path, opens }: Alert) =>
  opens
    ? `${path}${path.includes('?') ? '&' : '?'}${OPEN}=${encodeURIComponent(`${opens.kind}:${opens.id}`)}`
    : path;

export function readOpened(value: string | null): Opened | null {
  const [, kind, id] = /^(task|event):(.+)$/.exec(value ?? '') ?? [];
  return id && (kind === 'task' || kind === 'event') ? { kind, id } : null;
}
