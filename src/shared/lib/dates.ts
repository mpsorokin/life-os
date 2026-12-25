// A date in the planner is the user's local day as a YYYY-MM-DD string.
// No toISOString() here: it converts to UTC, so the day shifts in the evening or at night.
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

// 1 = Monday, 7 = Sunday
export const weekdayOf = (day: string) => ((fromDay(day).getDay() + 6) % 7) + 1;

export const mondayOf = (day: string) => addDays(day, 1 - weekdayOf(day));

export const weekOf = (day: string) =>
  Array.from({ length: 7 }, (_, i) => addDays(mondayOf(day), i));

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

// First day of the month, `offset` months away
export function monthStart(day: string, offset = 0): string {
  const d = fromDay(day);
  return toDay(new Date(d.getFullYear(), d.getMonth() + offset, 1));
}

// The given date in the month of `day`, or its last day if the month is shorter
export function dateInMonth(day: string, date: number): string {
  const d = fromDay(day);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return toDay(new Date(d.getFullYear(), d.getMonth(), Math.min(date, last)));
}

// All weeks that touch the month, Monday to Sunday
export function monthWeeks(day: string): string[][] {
  const weeks: string[][] = [];
  const next = monthStart(day, 1);
  for (let d = weekOf(monthStart(day))[0]; d && d < next; d = addDays(d, 7))
    weeks.push(weekOf(d));
  return weeks;
}

// «24 декабря»
export const dayAndMonth = (day: string) => {
  const d = fromDay(day);
  return `${d.getDate()} ${MONTHS[d.getMonth()]?.[1] ?? ''}`;
};

// «Чт, 24 декабря»
export const shortDate = (day: string) =>
  `${weekdayShort(day)}, ${dayAndMonth(day)}`;

// «21–27 декабря», «28 декабря – 3 января»
export function weekLabel(day: string): string {
  const from = mondayOf(day);
  const to = addDays(from, 6);
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${fromDay(from).getDate()}–${dayAndMonth(to)}`
    : `${dayAndMonth(from)} – ${dayAndMonth(to)}`;
}
