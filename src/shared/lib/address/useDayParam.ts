import { useSearchParams } from 'react-router';
import { isDay } from '../time/dates.ts';
import { useToday } from '../time/useNow.ts';

// The selected day lives in the URL (?day=2027-01-05), today has no parameter,
// so after midnight the page moves to the new day by itself. `kept` are the parameters
// that stay when another day is opened.
export function useDayParam(...kept: string[]) {
  const [params, setParams] = useSearchParams();
  const today = useToday();
  const asked = params.get('day');

  const openDay = (next: string) => {
    const address = new URLSearchParams(next === today ? {} : { day: next });
    for (const name of kept) {
      const value = params.get(name);
      if (value !== null) address.set(name, value);
    }
    void setParams(address, {
      replace: true,
      preventScrollReset: true,
      // The screen changes together with the URL: otherwise a quick second tap
      // would count the week from the previous day.
      flushSync: true,
    });
  };
  return { today, day: isDay(asked) ? asked : today, openDay };
}
