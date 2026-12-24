// Дата в планере — локальный день пользователя строкой YYYY-MM-DD.
// toISOString() здесь нельзя: он переводит в UTC, и вечером или ночью день съезжает.
const pad = (n: number) => String(n).padStart(2, '0');

export const toDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromDay(day: string): Date {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const isDay = (value: string | null): value is string =>
  value !== null &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  toDay(fromDay(value)) === value;

export function addDays(day: string, n: number): string {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 864e5);

// 1 = понедельник, 7 = воскресенье
export const weekdayOf = (day: string) => ((fromDay(day).getDay() + 6) % 7) + 1;

export const weekOf = (day: string) =>
  Array.from({ length: 7 }, (_, i) => addDays(day, 1 - weekdayOf(day) + i));

const WEEKDAYS = [
  ['Пн', 'Понедельник'],
  ['Вт', 'Вторник'],
  ['Ср', 'Среда'],
  ['Чт', 'Четверг'],
  ['Пт', 'Пятница'],
  ['Сб', 'Суббота'],
  ['Вс', 'Воскресенье'],
] as const;

export const weekdayShort = (day: string) =>
  WEEKDAYS[weekdayOf(day) - 1]?.[0] ?? '';
export const weekdayName = (day: string) =>
  WEEKDAYS[weekdayOf(day) - 1]?.[1] ?? '';

export const WEEKDAY_LABELS = WEEKDAYS.map(([short]) => short);

const MONTHS = [
  ['январь', 'января'],
  ['февраль', 'февраля'],
  ['март', 'марта'],
  ['апрель', 'апреля'],
  ['май', 'мая'],
  ['июнь', 'июня'],
  ['июль', 'июля'],
  ['август', 'августа'],
  ['сентябрь', 'сентября'],
  ['октябрь', 'октября'],
  ['ноябрь', 'ноября'],
  ['декабрь', 'декабря'],
] as const;

export const monthName = (day: string) =>
  MONTHS[fromDay(day).getMonth()]?.[0] ?? '';

// «24 декабря»
export const dayAndMonth = (day: string) => {
  const d = fromDay(day);
  return `${d.getDate()} ${MONTHS[d.getMonth()]?.[1] ?? ''}`;
};

// «Чт, 24 декабря»
export const shortDate = (day: string) =>
  `${weekdayShort(day)}, ${dayAndMonth(day)}`;
