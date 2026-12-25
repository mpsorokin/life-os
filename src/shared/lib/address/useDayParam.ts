import { useSearchParams } from 'react-router';
import { isDay } from '../time/dates.ts';
import { useToday } from '../time/useNow.ts';

// The selected day lives in the URL (?day=2027-01-05), today has no parameter,
// so after midnight the page moves to the new day by itself.
export function useDayParam() {
  const [params, setParams] = useSearchParams();
  const today = useToday();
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
  return { today, day: isDay(asked) ? asked : today, openDay };
}
