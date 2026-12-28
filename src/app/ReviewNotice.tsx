import { useLocation, useMatches, useNavigate } from 'react-router';
import { offerFor, offerStore } from '@/app/reviewOffer.ts';
import { sectionOf } from '@/app/sections.ts';
import { beginReview, usePlanner } from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  minuteOf,
  planDay,
  useNow,
  useStoredValue,
  weekLabel,
} from '@/shared/lib/index.ts';

// A line above Today and the planner. It covers nothing and takes two answers
// besides “start”: not now and not at all.
export default function ReviewNotice() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const answer = useStoredValue(offerStore);
  const section = sectionOf(useMatches());
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const offer = offerFor(planner, answer, today, minuteOf(now));
  if (
    !offer ||
    (section !== 'today' && section !== 'planner') ||
    pathname === PATHS.review
  )
    return null;
  const { monday, review } = offer;

  const start = async () => {
    await beginReview(monday);
    await navigate(pathTo.review(monday), { state: { open: true } });
  };

  return (
    <section className="notice" aria-label="Weekly review">
      {review
        ? `The review of ${weekLabel(monday)} is not finished.`
        : `Look back at ${weekLabel(monday)} and plan the next week, 3 to 5 minutes.`}
      <button
        type="button"
        className="link-button"
        onClick={() => void start()}
      >
        {review ? 'Continue' : 'Start'}
      </button>
      <button
        type="button"
        className="link-button"
        onClick={() => offerStore.set({ ...answer, later: today })}
      >
        Later
      </button>
      <button
        type="button"
        className="link-button"
        onClick={() => offerStore.set({ ...answer, skipped: monday })}
      >
        Skip this week
      </button>
    </section>
  );
}
