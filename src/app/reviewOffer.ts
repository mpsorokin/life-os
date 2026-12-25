// The offer to look back at the week that is over. What was answered to it belongs
// to this browser: a finished review is in the plan itself.
import {
  isEmptyWeek,
  reviewOf,
  reviewWeek,
  weekResult,
  type Planner,
  type Review,
} from '@/entities/planner/index.ts';
import { isDay, isRecord, storedValue, weekdayOf } from '@/shared/lib/index.ts';

export const EVENING = 18 * 60; // of Sunday, when the week is almost over

export interface Answer {
  later: string | null; // the day it was put off on
  skipped: string | null; // Monday of the week not to be reviewed
}

const dayOrNull = (raw: unknown) =>
  typeof raw === 'string' && isDay(raw) ? raw : null;

export const offerStore = storedValue<Answer>('reviewOffer', (raw) => ({
  later: isRecord(raw) ? dayOrNull(raw.later) : null,
  skipped: isRecord(raw) ? dayOrNull(raw.skipped) : null,
}));

export interface Offer {
  monday: string;
  review: Review | undefined; // a draft to go on with
}

// From Sunday evening until the review is finished or skipped, or another week is
// over. Nothing is offered for the example and for a week with nothing in it.
export function offerFor(
  planner: Planner,
  { later, skipped }: Answer,
  today: string,
  minute: number,
): Offer | null {
  if (planner.example || later === today) return null;
  if (weekdayOf(today) === 7 && minute < EVENING) return null;
  const monday = reviewWeek(today);
  const review = reviewOf(planner, monday);
  if (monday === skipped || review?.finished) return null;
  if (!review && isEmptyWeek(weekResult(planner, null, monday, today)))
    return null;
  return { monday, review };
}
