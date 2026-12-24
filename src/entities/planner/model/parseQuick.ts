// Быстрый ввод: «зал вт 19:00», «созвон завтра в 11»
import { addDays, weekdayOf } from '@/shared/lib/index.ts';
import type { Direction } from './types.ts';

export interface QuickTask {
  title: string;
  date: string | null;
  time: string | null;
  dir: Direction;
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

  for (let i = 0; i < words.length; i++) {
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

  const title = kept.join(' ');
  return {
    title: title.charAt(0).toUpperCase() + title.slice(1),
    date: date ?? (time ? today : null),
    time,
    dir: directionOf(title),
  };
}
