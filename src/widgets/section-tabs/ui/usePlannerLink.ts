import { useSearchParams } from 'react-router';
import { isDay } from '@/shared/lib/index.ts';

// Only the date is shared. A project, habit or time entry belongs to its own page.
export function usePlannerLink() {
  const [params] = useSearchParams();
  const day = params.get('day');
  return (path: string) =>
    isDay(day) ? path + (path.includes('?') ? '&' : '?') + 'day=' + day : path;
}
