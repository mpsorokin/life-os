// What the address of the page says: ?day= to write down or correct, ?period= to show
import { addDays, isDay } from '@/shared/lib/index.ts';

export const PERIODS = [
  ['30', '30 days'],
  ['42', '6 weeks'],
  ['90', '90 days'],
  ['365', 'Year'],
] as const;
export type Period = (typeof PERIODS)[number][0];

export const USUAL: Period = '42';

export function readQuery(params: URLSearchParams, today: string) {
  const day = params.get('day');
  const period = params.get('period');
  return {
    // There is no weight for a day ahead.
    day: isDay(day) && day <= today ? day : today,
    period: PERIODS.find(([id]) => id === period)?.[0] ?? USUAL,
  };
}

// The last days up to today
export const rangeOf = (period: Period, today: string) => ({
  from: addDays(today, 1 - Number(period)),
  to: today,
});
