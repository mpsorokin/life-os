import type { MouseEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { courseStore, courseTextOrder } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { isRecord, useStoredValue } from '@/shared/lib/index.ts';

// Use the original history entry for an in-library visit. Shared links and
// lessons opened directly need a real destination, also when a text is missing.
export function useLibraryBack() {
  const { id } = useParams();
  const location = useLocation();
  const { search } = location;
  const state: unknown = location.state;
  const { texts } = useStoredValue(courseStore);
  const navigate = useNavigate();
  const depth =
    isRecord(state) &&
    typeof state.libraryDepth === 'number' &&
    Number.isSafeInteger(state.libraryDepth) &&
    state.libraryDepth > 0
      ? state.libraryDepth
      : 0;
  const to =
    !search && texts && id && courseTextOrder(id) !== undefined
      ? PATHS.goalReading
      : PATHS.reading + search;
  const goBack = () => {
    if (depth) void navigate(-depth);
    else void navigate(to, { replace: true });
  };
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    goBack();
  };
  return {
    link: { to, onClick },
    goBack,
    search,
    // Browser Back visits the previous chapter. Library leaves the whole chain.
    next: depth ? { libraryDepth: depth + 1 } : undefined,
  };
}
