import { useSearchParams } from 'react-router';
import { isDay, toDay } from './dates.ts';
import { useNow } from './useNow.ts';

// Выбранный день живёт в адресе (?day=2027-01-05), сегодняшний — без параметра,
// чтобы после полуночи страница сама перешла на новый день.
export function useDayParam() {
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const today = toDay(now);
  const asked = params.get('day');

  const openDay = (next: string) => {
    void setParams(next === today ? {} : { day: next }, {
      replace: true,
      preventScrollReset: true,
      // Экран меняется вместе с адресом: иначе второе быстрое нажатие
      // отсчитает неделю от прежнего дня.
      flushSync: true,
    });
  };
  return { now, today, day: isDay(asked) ? asked : today, openDay };
}
