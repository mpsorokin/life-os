import { useSearchParams } from 'react-router';
import { isDay } from './time/dates.ts';
import { toDay } from './time/moments.ts';
import { useNow } from './time/useNow.ts';

// Where the plan of a day is. Today has no parameter.
export const dayLink = (day: string, today: string) =>
  day === today ? '/' : `/?day=${day}`;

// The selected day lives in the URL (?day=2027-01-05), today has no parameter,
// so after midnight the page moves to the new day by itself.
export function useDayParam() {
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const today = toDay(now);
  const asked = params.get('day');

  const openDay = (next: string) => {
    void setParams(next === today ? {} : { day: next }, {
      replace: true,
      preventScrollReset: true,
      // The screen changes together with the URL: otherwise a quick second tap
      // would count the week from the previous day.
      flushSync: true,
    });
  };
  return { now, today, day: isDay(asked) ? asked : today, openDay };
}
