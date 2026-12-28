import {
  availableOn,
  LATEST_HOUR,
  type CalendarSettings,
} from '@/entities/account/index.ts';
import {
  lengthLabel,
  onGrid,
  startOn,
  type DayDraft,
  type DraftRow,
  type ItemEdit,
  type Planner,
  type Standing,
} from '@/entities/planner/index.ts';
import {
  DAY,
  isNight,
  isTime,
  minuteIn,
  toMinutes,
} from '@/shared/lib/index.ts';

const LATEST = LATEST_HOUR * 60;

/* The hours of a day */

// When a day starts and ends if nobody has said it yet: today starts now
export function hoursOn(
  calendar: CalendarSettings,
  day: string,
  today: string,
  now: number,
): { start: number; until: number } {
  const start =
    day === today
      ? minuteIn(day, onGrid(now, calendar.step))
      : toMinutes(calendar.planFrom);
  const end = availableOn(calendar, day).all.at(-1)?.end ?? DAY;
  // An hour before the end of the day it goes on as long as the night lets it.
  const until = end >= start + 60 ? end : start + 60 <= DAY ? DAY : LATEST;
  return { start, until: Math.min(until, LATEST) };
}

// The minutes that the fields of the form stand for, null: not times yet
export function readHours(start: string, until: string) {
  if (!isTime(start) || !isTime(until)) return null;
  const from = toMinutes(start) + (isNight(start) ? DAY : 0);
  let to = toMinutes(until);
  while (to <= from) to += DAY;
  return { start: from, until: to };
}

export const isTooLate = ({ until }: { until: number }) => until > LATEST;

/* The draft in words */

export interface Line {
  key: string;
  title: string;
  start: number;
  end: number;
  row: DraftRow | null; // null: it is in the plan and stays
  part: number;
  standing: Standing | null;
}

// Everything with an hour, earliest first
export const linesOf = ({ rows, standing }: DayDraft): Line[] =>
  [
    ...standing.map((one) => ({
      ...{ key: one.id, title: one.title, start: one.start, end: one.end },
      ...{ row: null, part: 0, standing: one },
    })),
    ...rows.flatMap((row) =>
      row.parts.map(({ start, minutes }, part) => ({
        key: `${row.item.id}/${part}`,
        title: row.item.title,
        ...{ start, end: start + minutes, row, part, standing: null },
      })),
    ),
  ].sort((a, b) => a.start - b.start || a.end - b.end);

const isBlock = ({ row, standing }: Line) =>
  (row?.item.kind ?? standing?.kind) === 'block';

// What a part put by hand stands on. Its rule never puts it on anything.
const under = (line: Line, lines: Line[]) =>
  lines.find(
    (other) =>
      other !== line &&
      other.start < line.end &&
      other.end > line.start &&
      !(isBlock(other) && other.start <= line.start && other.end >= line.end),
  );

// Why a part is where it is: new or moved, from where and by what
export function noteOf(
  line: Line,
  lines: Line[],
  planner: Planner,
  day: string,
  start: number,
): string {
  const { row, part, standing } = line;
  if (!row)
    return standing?.kind === 'task' &&
      'done' in standing.source &&
      standing.source.done
      ? 'done'
      : 'in the plan, stays';
  const { parts, wanted, because, byHand } = row;
  const place = parts[part];
  const task = planner.tasks.find(({ id }) => id === place?.was);
  const isMoved = part === 0 && wanted !== null && wanted !== line.start;
  const over = byHand && under(line, lines);
  return [
    place?.was === null
      ? 'new'
      : place?.same
        ? 'in the plan, stays'
        : task?.time === null
          ? 'gets an hour'
          : 'changes',
    parts.length > 1 && `part ${part + 1} of ${parts.length}`,
    isMoved &&
      `moved from ${startOn(day, wanted)}: ${
        because
          ? `“${because}” is there`
          : wanted < start
            ? 'the day starts later'
            : 'there is no room'
      }`,
    byHand && 'placed by you',
    over && `overlaps with “${over.title}”`,
  ]
    .filter(Boolean)
    .join(', ');
}

// Items that need no place, and why
export const QUIET: Partial<Record<DraftRow['state'], string>> = {
  kept: 'changed or begun since, stays as it is',
  there: 'the day has it already',
  series: 'comes from its series',
  absent: 'its series does not come on this day',
};

// “3 new, 1 changed, 1 to remove”
export const changesOf = ({ added, changed, gone }: DayDraft) =>
  [
    added > 0 && `${added} new`,
    changed > 0 && `${changed} changed`,
    gone.length > 0 && `${gone.length} removed`,
  ]
    .filter(Boolean)
    .join(', ');

// Null: the item goes by the rule of its template again
export const withEdit = (
  edits: Record<string, ItemEdit>,
  item: string,
  edit: ItemEdit | null,
): Record<string, ItemEdit> =>
  edit
    ? { ...edits, [item]: edit }
    : Object.fromEntries(Object.entries(edits).filter(([id]) => id !== item));

// What has no hour in the day, or is left out of it by hand
export const isOut = ({ state, item, missing }: DraftRow) =>
  missing > 0 || (state === 'off' && !item.optional);

// What becomes of that with Save: “2 left out, 1 to the week”
export function lostOf({ rows }: DayDraft): string {
  const out = rows.filter(isOut);
  const count = (rest: DraftRow['rest']) =>
    out.filter((row) => (row.state === 'off' ? null : row.rest) === rest)
      .length;
  const [lost, week, list] = [count(null), count('week'), count('list')];
  return [
    lost > 0 && `${lost} left out`,
    week > 0 && `${week} to the week`,
    list > 0 && `${list} without an hour`,
  ]
    .filter(Boolean)
    .join(', ');
}

export const roomOf = ({ missing, free }: DayDraft) =>
  missing > 0
    ? `${lengthLabel(missing)} did not fit`
    : `${lengthLabel(free)} stay free`;
