import { useEffect } from 'react';
import { PATHS } from '@/shared/config/index.ts';
import { useLocation, useSearchParams } from 'react-router';
import { isDay } from '@/shared/lib/index.ts';

// A board filter follows the Board link in this tab. Direct addresses always win.
let boardFilter = '';

export function usePlannerLink() {
  const [params] = useSearchParams();
  const day = params.get('day');
  const board = useLocation().pathname === PATHS.work;
  const filter = board
    ? params.has('project')
      ? '?project=' + encodeURIComponent(params.get('project') ?? '')
      : params.has('lanes')
        ? '?lanes'
        : ''
    : boardFilter;
  useEffect(() => {
    if (board) boardFilter = filter;
  }, [board, filter]);
  return (path: string) => {
    const target = path === PATHS.work ? path + filter : path;
    return isDay(day)
      ? target + (target.includes('?') ? '&' : '?') + 'day=' + day
      : target;
  };
}
