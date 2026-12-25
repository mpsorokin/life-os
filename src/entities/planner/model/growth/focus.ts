// Focus sessions. The id is made at the start, so saving twice changes nothing.
import { upsert } from '@/shared/lib/index.ts';
import type { FocusSession, Planner } from '../types.ts';

export const saveFocus = (
  planner: Planner,
  session: FocusSession,
): Planner => ({ ...planner, focus: upsert(planner.focus, session) });

export const focusOn = (planner: Planner, day: string) =>
  planner.focus
    .filter((session) => session.date === day)
    .reduce((sum, session) => sum + session.minutes, 0);
