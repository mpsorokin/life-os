// Quick entry: “gym tue 19:00”, “call tomorrow at 11”, “report by fri 18:00”,
// “clean up this week”, “standup every mon 10:00”.
import { addDays, mondayOf, pad2, weekdayOf } from '@/shared/lib/index.ts';
import type { Deadline, Direction, RepeatRule } from '../types.ts';

export interface QuickTask {
  title: string;
  date: string | null;
  time: string | null;
  dir: Direction;
  week?: string;
  due?: Deadline;
  rule?: RepeatRule;
}

const WEEKDAYS = [
  ['mon', 'monday'],
  ['tue', 'tues', 'tuesday'],
  ['wed', 'wednesday'],
  ['thu', 'thur', 'thurs', 'thursday'],
  ['fri', 'friday'],
  ['sat', 'saturday'],
  ['sun', 'sunday'],
];
const DAYS_AHEAD = new Map([
  ['today', 0],
  ['tomorrow', 1],
]);
const UNITS = new Map<string, RepeatRule['unit']>([
  ['day', 'day'],
  ['week', 'week'],
  ['month', 'month'],
  ['year', 'year'],
]);
const WORKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [6, 7];
const DAY_SETS = new Map([
  ['weekday', WORKDAYS],
  ['weekdays', WORKDAYS],
  ['weekend', WEEKEND],
  ['weekends', WEEKEND],
]);
// Weeks from now
const WEEKS = new Map([
  ['this week', 0],
  ['next week', 1],
]);
const clean = (word: string | undefined) =>
  word?.toLowerCase().replace(/[.,]$/, '') ?? '';

const weekdayFrom = (word: string) =>
  WEEKDAYS.findIndex((names) => names.includes(word)) + 1;

function dayFrom(word: string, today: string): string | null {
  const ahead = DAYS_AHEAD.get(word);
  if (ahead !== undefined) return addDays(today, ahead);
  const weekday = weekdayFrom(word);
  return weekday === 0
    ? null
    : addDays(today, (weekday - weekdayOf(today) + 7) % 7);
}

function timeFrom(word: string, hourOnly: boolean): string | null {
  // “7pm”, “7:30am”
  const half = /^(1[0-2]|0?[1-9])(?::([0-5]\d))?(am|pm)$/.exec(word);
  if (half) {
    const hour = (Number(half[1]) % 12) + (half[3] === 'pm' ? 12 : 0);
    return `${pad2(hour)}:${half[2] ?? '00'}`;
  }
  const full = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(word);
  if (full) return `${full[1]?.padStart(2, '0')}:${full[2]}`;
  return hourOnly && /^([01]?\d|2[0-3])$/.test(word)
    ? `${word.padStart(2, '0')}:00`
    : null;
}

interface Found {
  words: number; // how many words it takes
  week?: string;
  due?: Deadline;
  rule?: RepeatRule;
}

function repeatFrom([first = '', second = '']: string[]): Found | null {
  const every = (unit: RepeatRule['unit'], days?: number[]) => ({
    words: 2,
    rule: { unit, every: 1, ...(days && { days }) },
  });
  const days = DAY_SETS.get(second);
  if (days && (first === 'every' || first === 'on')) return every('week', days);
  if (first !== 'every') return null;
  const unit = UNITS.get(second);
  const weekday = weekdayFrom(second);
  if (unit) return every(unit);
  return weekday === 0 ? null : every('week', [weekday]);
}

function weekFrom(words: string[], today: string): Found | null {
  const ahead = WEEKS.get(words.slice(0, 2).join(' '));
  return ahead === undefined
    ? null
    : { words: 2, week: addDays(mondayOf(today), ahead * 7) };
}

function deadlineFrom(words: string[], today: string): Found | null {
  const [first = '', second = '', third = '', fourth = ''] = words;
  if (first !== 'by') return null;
  const date = dayFrom(second, today);
  if (!date) {
    const time = timeFrom(second, false);
    return time ? { words: 2, due: { date: today, time } } : null;
  }
  const preposition = third === 'at';
  const time = timeFrom(preposition ? fourth : third, preposition);
  return {
    words: time ? (preposition ? 4 : 3) : 2,
    due: { date, time },
  };
}

// A phrase of several words at the start of the list
const phraseFrom = (words: string[], today: string): Found | null =>
  repeatFrom(words) ?? weekFrom(words, today) ?? deadlineFrom(words, today);

// The day a repeating task starts on if none is named
function startOf({ unit, days }: RepeatRule, today: string): string {
  if (unit !== 'week' || !days) return today;
  const ahead = days.map((day) => (day - weekdayOf(today) + 7) % 7);
  return addDays(today, Math.min(...ahead));
}

function directionOf(title: string): Direction {
  const text = title.toLowerCase();
  if (/(^|\s)(gym|workout|training|pull-?ups|running)/.test(text)) return 'gym';
  if (/problem|leetcode|algorithm/.test(text)) return 'alg';
  if (/python|fastapi|sqlalchemy|langchain|langgraph/.test(text))
    return 'python';
  if (/react|css|typescript|frontend/.test(text)) return 'front';
  return 'life';
}

export function parseQuick(text: string, today: string): QuickTask {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const kept: string[] = [];
  let date: string | null = null;
  let time: string | null = null;
  const found: Omit<Found, 'words'> = {};

  for (let i = 0; i < words.length; i++) {
    // “A plan for next week” is about the week, it is not when to do it.
    const phrase =
      clean(words[i - 1]) === 'for'
        ? null
        : phraseFrom(words.slice(i, i + 4).map(clean), today);
    if (phrase) {
      const { words: length, ...rest } = phrase;
      Object.assign(found, rest);
      i += length - 1;
      continue;
    }
    const word = clean(words[i]);
    const next = clean(words[i + 1]);
    const day = dayFrom(word === 'on' ? next : word, today);
    const hour = timeFrom(word === 'at' ? next : word, word === 'at');
    if (!date && day) date = day;
    else if (!time && hour) time = hour;
    else {
      kept.push(words[i] ?? '');
      continue;
    }
    if (word === 'on' || word === 'at') i++;
  }

  const { rule, due } = found;
  // “Every week” without a day or a time: any day of the week will do.
  const weekly = rule?.unit === 'week' && !rule.days && !date && !time;
  const week = date || time ? undefined : weekly ? mondayOf(today) : found.week;
  if (rule && !date && !week) date = startOf(rule, today);

  const title = kept.join(' ');
  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    date: date ?? (time ? today : null),
    time,
    dir: directionOf(title),
    ...(week && { week }),
    ...(due && { due }),
    ...(rule && { rule }),
  };
}
