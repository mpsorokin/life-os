// Time of day: HH:MM as text, or minutes from midnight.
import { formatsStore } from './formats.ts';

export const pad2 = (n: number) => String(n).padStart(2, '0');

export const isTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

// How a time is stored and compared. On the screen it goes through timeLabel().
export const toTime = (minutes: number) =>
  `${pad2(Math.floor(minutes / 60) % 24)}:${pad2(minutes % 60)}`;

const half = (hour: number) => (hour % 24 < 12 ? 'AM' : 'PM');

// “19:00” or “7:00 PM”
export function timeLabel(
  time: string,
  clock = formatsStore.get().clock,
): string {
  if (clock === '24') return time;
  const [h = 0] = time.split(':').map(Number);
  return `${h % 12 || 12}:${time.slice(3)} ${half(h)}`;
}

// A mark on a scale of hours: “9:00” or “9 AM”
export function hourLabel(minute: number): string {
  const hour = Math.floor(minute / 60) % 24;
  return formatsStore.get().clock === '24'
    ? `${hour}:00`
    : `${hour % 12 || 12} ${half(hour)}`;
}
