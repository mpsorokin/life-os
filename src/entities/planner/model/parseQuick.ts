// Quick entry: «зал вт 19:00», «созвон завтра в 11», «отчёт до пт 18:00»,
// «убраться на неделе», «планёрка каждый пн 10:00»
import { addDays, mondayOf, weekdayOf } from '@/shared/lib/index.ts';
import type { Deadline, Direction, RepeatRule } from './types.ts';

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
  ['пн', 'понедельник'],
  ['вт', 'вторник'],
  ['ср', 'среда', 'среду'],
  ['чт', 'четверг'],
  ['пт', 'пятница', 'пятницу'],
  ['сб', 'суббота', 'субботу'],
  ['вс', 'воскресенье'],
];

const clean = (word: string | undefined) =>
  word?.toLowerCase().replace(/[.,]$/, '') ?? '';

function dayFrom(word: string, today: string): string | null {
  if (word === 'сегодня') return today;
  if (word === 'завтра') return addDays(today, 1);
  if (word === 'послезавтра') return addDays(today, 2);
  const index = WEEKDAYS.findIndex((names) => names.includes(word));
  return index < 0
    ? null
    : addDays(today, (index + 1 - weekdayOf(today) + 7) % 7);
}

function timeFrom(word: string, hourOnly: boolean): string | null {
  const full = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(word);
  if (full) return `${full[1]?.padStart(2, '0')}:${full[2]}`;
  return hourOnly && /^([01]?\d|2[0-3])$/.test(word)
    ? `${word.padStart(2, '0')}:00`
    : null;
}

const UNITS: Record<string, RepeatRule['unit']> = {
  день: 'day',
  неделю: 'week',
  месяц: 'month',
  год: 'year',
};
const DAY_SETS: Record<string, number[]> = {
  будням: [1, 2, 3, 4, 5],
  выходным: [6, 7],
};

interface Found {
  words: number; // how many words it takes
  week?: string;
  due?: Deadline;
  rule?: RepeatRule;
}

// A phrase of several words at the start of the list
function phraseFrom(words: string[], today: string): Found | null {
  const [first = '', second = '', third = '', fourth = ''] = words;
  const every = (unit: RepeatRule['unit'], days?: number[]) => ({
    words: 2,
    rule: { unit, every: 1, ...(days && { days }) },
  });

  if (/^кажд(ый|ую|ое)$/.test(first)) {
    const unit = UNITS[second];
    const day = WEEKDAYS.findIndex((names) => names.includes(second));
    if (unit) return every(unit);
    return day < 0 ? null : every('week', [day + 1]);
  }
  if (first === 'по' && DAY_SETS[second])
    return every('week', DAY_SETS[second]);

  if (first === 'на') {
    if (second === 'неделе') return { words: 2, week: mondayOf(today) };
    if (third !== 'неделе') return null;
    if (second === 'этой') return { words: 3, week: mondayOf(today) };
    if (second === 'следующей')
      return { words: 3, week: addDays(mondayOf(today), 7) };
    return null;
  }

  if (first === 'до') {
    const day = dayFrom(second, today);
    if (!day) {
      const time = timeFrom(second, false);
      return time ? { words: 2, due: { date: today, time } } : null;
    }
    const preposition = third === 'в';
    const time = timeFrom(preposition ? fourth : third, preposition);
    return {
      words: time ? (preposition ? 4 : 3) : 2,
      due: { date: day, time },
    };
  }
  return null;
}

// The day a repeating task starts on if none is named
function startOf({ unit, days }: RepeatRule, today: string): string {
  if (unit !== 'week' || !days) return today;
  const ahead = days.map((day) => (day - weekdayOf(today) + 7) % 7);
  return addDays(today, Math.min(...ahead));
}

function directionOf(title: string): Direction {
  const text = title.toLowerCase();
  if (/(^|\s)(зал|трениров|турник|пробежк)/.test(text)) return 'gym';
  if (/задач|leetcode|алгоритм/.test(text)) return 'alg';
  if (/react|css|typescript|верст|фронт/.test(text)) return 'front';
  return 'life';
}

export function parseQuick(text: string, today: string): QuickTask {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const kept: string[] = [];
  let date: string | null = null;
  let time: string | null = null;
  const found: Omit<Found, 'words'> = {};

  for (let i = 0; i < words.length; i++) {
    const phrase = phraseFrom(words.slice(i, i + 4).map(clean), today);
    if (phrase) {
      const { words: length, ...rest } = phrase;
      Object.assign(found, rest);
      i += length - 1;
      continue;
    }
    const word = clean(words[i]);
    const next = clean(words[i + 1]);
    const preposition = word === 'в' || word === 'во';
    const day = dayFrom(preposition ? next : word, today);
    const hour = timeFrom(preposition ? next : word, preposition);
    if (!date && day) date = day;
    else if (!time && hour) time = hour;
    else {
      kept.push(words[i] ?? '');
      continue;
    }
    if (preposition) i++;
  }

  const { rule, due } = found;
  // «каждую неделю» without a day or a time: any day of the week will do.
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
