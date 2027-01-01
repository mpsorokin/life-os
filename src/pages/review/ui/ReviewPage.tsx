import { useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import {
  beginReview,
  isEmptyWeek,
  lengthLabel,
  reviewOf,
  reviewWeek,
  usePlanner,
  weekResult,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  isDay,
  isRecord,
  mondayOf,
  planDay,
  useFocusNext,
  useNow,
  weekLabel,
} from '@/shared/lib/index.ts';
import { Icon, shareStyle, WeekSwitch } from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import { STEPS } from '../model/labels.ts';
import Draft from './Draft.tsx';
import Finished from './Finished.tsx';
import './review.css';

export default function ReviewPage() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const asked = params.get('day');
  const usual = reviewWeek(today);
  const monday = isDay(asked) ? mondayOf(asked) : usual;
  const thisWeek = mondayOf(today);
  const review = reviewOf(planner, monday);

  // A draft found here is offered first, one that was just asked for is open.
  const state: unknown = useLocation().state;
  const [opened, setOpened] = useState(
    isRecord(state) && state.open === true ? monday : null,
  );
  const page = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(page);
  const focusTop = () => focusNext('.review h2');

  const openWeek = (day: string) =>
    void setParams(
      { day },
      { replace: true, preventScrollReset: true, flushSync: true },
    );
  const start = async () => {
    await beginReview(monday);
    focusTop();
    setOpened(monday);
  };

  const content = () => {
    if (monday > thisWeek)
      return (
        <section className="card">
          <h2>This week has not begun yet</h2>
          <p className="muted">There is nothing to look back at.</p>
        </section>
      );
    if (review?.finished)
      return <Finished planner={planner} review={review} today={today} />;
    if (review && opened === monday)
      return (
        <Draft
          key={monday}
          planner={planner}
          review={review}
          today={today}
          now={now}
          onStep={focusTop}
          onDrop={() => {
            focusTop();
            setOpened(null);
          }}
        />
      );
    const step = STEPS.findIndex(([id]) => id === review?.step);
    const result = review?.result ?? weekResult(planner, null, monday, today);
    const isEmpty = !review && isEmptyWeek(result);
    const share = result.tasks.total
      ? result.tasks.done / result.tasks.total
      : 0;
    return (
      <>
        <div className="review-welcome">
          <section className="card review-intro">
            <h2 tabIndex={-1}>
              {review
                ? 'This review is not finished'
                : result.tasks.total > result.tasks.done
                  ? `${result.tasks.total - result.tasks.done} unfinished ${result.tasks.total - result.tasks.done === 1 ? 'task' : 'tasks'}`
                  : 'Look back and go on'}
            </h2>
            <p>
              {review
                ? `You stopped at step ${step + 1} of ${STEPS.length}: ${STEPS[step]?.[1]}. Nothing in the plan has changed yet.`
                : isEmpty
                  ? 'Nothing was planned for this week. You can go straight to the next one.'
                  : 'See what the week came to, sort out what is left and choose up to three results for the next one. It takes 3 to 5 minutes.'}
            </p>
            {!review && !isEmpty && (
              <p className="muted">
                The plan of the week and its results are put aside at the start.
                What you choose here for a task waits until you finish.
                {monday === thisWeek &&
                  today < addDays(monday, 6) &&
                  ' This week is not over yet, so what is planned for the days ahead will count as not done.'}
              </p>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (!review) return void start();
                focusTop();
                setOpened(monday);
              }}
            >
              {review
                ? 'Continue'
                : isEmpty
                  ? 'Plan the next week'
                  : 'Start the review'}
            </button>
          </section>
          <aside className="card review-summary">
            <h2>Week at a glance</h2>
            <div>
              <b style={shareStyle(share)}>
                {result.tasks.total ? Math.round(share * 100) + '%' : '–'}
              </b>
              <span>
                {result.tasks.done} of {result.tasks.total} tasks done
              </span>
            </div>
            <p>
              Focus <b>{lengthLabel(result.focus)}</b>
            </p>
            <p>
              Habits{' '}
              <b>
                {result.habits.done} of {result.habits.total}
              </b>
            </p>
            <p>
              Training days <b>{result.workouts.done}</b>
            </p>
          </aside>
        </div>
        <ol className="card review-outline">
          {STEPS.map(([id, label], i) => (
            <li
              key={id}
              aria-current={i === Math.max(0, step) ? 'step' : undefined}
            >
              <b>{i + 1}</b>
              {label}
            </li>
          ))}
        </ol>
      </>
    );
  };

  return (
    <div ref={page}>
      <PlannerHead
        planner={planner}
        title="Weekly review"
        about={weekLabel(monday)}
      >
        <WeekSwitch
          label={usual === thisWeek ? 'This week' : 'Last week'}
          nextDisabled={monday >= thisWeek}
          onPrevious={() => openWeek(addDays(monday, -7))}
          onReset={() => openWeek(usual)}
          onNext={() => openWeek(addDays(monday, 7))}
        />
      </PlannerHead>
      <div className="review">{content()}</div>
      {monday <= thisWeek && (
        <Link className="add" to={pathTo.insights('week', monday)}>
          <Icon name="chart" />
          Insights for this week
        </Link>
      )}
    </div>
  );
}
