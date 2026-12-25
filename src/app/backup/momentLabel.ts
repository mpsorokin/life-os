import { clockOf, fullDate, timeLabel, toDay } from '@/shared/lib/index.ts';

// “25 December 2026, 13:05”
export function momentLabel(moment: string | number): string {
  const date = new Date(moment);
  return `${fullDate(toDay(date))}, ${timeLabel(clockOf(date))}`;
}
