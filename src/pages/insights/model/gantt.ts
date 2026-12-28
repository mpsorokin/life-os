// The tasks of a day by the hour, in minutes from its midnight. After the next one
// the count goes on, as in the plan.
import { hourScale, spanOf } from '@/entities/planner/index.ts';
import {
  DAY,
  daysBetween,
  minuteOf,
  planDay,
  toDay,
  type Span,
} from '@/shared/lib/index.ts';
import type { DayReport, DayTask } from './day.ts';

export interface GanttRow {
  item?: DayTask; // none: tracked time without a task
  plan: Span | null;
  spent: Span[];
  focus: Span[];
  done?: number;
}

const SHORTEST = 6 * 60; // fewer hours than that make a minute look long

export function dayGantt({ tasks, loosePieces }: DayReport, day: string) {
  const minuteIn = (moment: number) =>
    minuteOf(moment) + daysBetween(day, toDay(moment)) * DAY;
  const onClock = ({ start, end }: Span): Span => ({
    start: minuteIn(start),
    end: minuteIn(end),
  });
  const spansOf = ({ plan, spent, focus, done }: GanttRow): Span[] => [
    ...(plan ? [plan] : []),
    ...spent,
    ...focus,
    ...(done === undefined ? [] : [{ start: done, end: done }]),
  ];
  const firstOf = (row: GanttRow) =>
    Math.min(...spansOf(row).map(({ start }) => start));

  const rows = tasks
    .map((item): GanttRow => {
      const { task, planned, doneAt, pieces, sessions } = item;
      return {
        item,
        plan: planned ? spanOf(task) : null,
        spent: pieces.map(onClock),
        focus: sessions.map(onClock),
        ...(doneAt !== undefined &&
          planDay(doneAt) === day && { done: minuteIn(doneAt) }),
      };
    })
    .filter((row) => spansOf(row).length > 0)
    .sort((a, b) => firstOf(a) - firstOf(b));
  const missing = tasks.length - rows.length;
  if (loosePieces.length > 0)
    rows.push({ plan: null, spent: loosePieces.map(onClock), focus: [] });

  const spans = rows.flatMap(spansOf);
  const first = Math.min(...spans.map(({ start }) => start));
  const last = Math.max(first, ...spans.map(({ end }) => end));
  const tight = hourScale([], { start: first, end: last });
  // A short day gets its hours after it, or before it if the midnight is near.
  const to = Math.max(tight.to, Math.min(tight.from + SHORTEST, DAY));
  const from = Math.min(tight.from, to - SHORTEST);
  return { ...hourScale([], { start: from, end: to }), rows, missing };
}
