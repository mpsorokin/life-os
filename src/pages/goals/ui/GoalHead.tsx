import { useState } from 'react';
import { Link } from 'react-router';
import {
  canPinGoal,
  isGoalPinned,
  MAX_GOALS,
  pinGoal,
  todayStore,
} from '@/entities/account/index.ts';
import {
  changePlanner,
  changeWithUndo,
  countGoal,
  courseStore,
  CourseText,
  isCourse,
  isGoalActive,
  lostSources,
  pauseGoal,
  progressOf,
  reopenGoal,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { fullDate, useStoredValue } from '@/shared/lib/index.ts';
import { Icon, showToast } from '@/shared/ui/index.ts';
import { periodLabel } from '../model/labels.ts';
import CompleteDialog from './CompleteDialog.tsx';
import GoalBar from './GoalBar.tsx';

interface Props {
  goal: Goal;
  planner: Planner;
  today: string;
  onEdit: () => void;
}

// What the goal waits for from the user, if anything
function noticeOf(planner: Planner, goal: Goal): string | null {
  const { share, problem } = countGoal(planner, goal);
  const { kind } = progressOf(goal);
  const lost = [...new Set(lostSources(planner, goal))];
  if (lost.length > 0)
    return `The goal counted on a ${lost.join(' and a ')} that was deleted. Choose another one.`;
  if (problem === 'reached')
    return 'The starting value is the target already. Complete the goal to confirm it, or change the target.';
  if (problem === 'empty')
    return kind === 'checklist'
      ? 'There is nothing to count yet. Add the first step below, or choose another way of counting.'
      : 'There is nothing to count yet. Choose what the goal is counted by.';
  return share === 1
    ? 'Everything is done. Complete the goal to keep the result and the date.'
    : null;
}

export default function GoalHead({ goal, planner, today, onEdit }: Props) {
  const [completing, setCompleting] = useState(false);
  const layout = useStoredValue(todayStore);
  const { texts } = useStoredValue(courseStore);
  const pinned = isGoalPinned(layout, goal.id);
  const open = planner.goals.filter(isGoalActive).map(({ id }) => id);
  const canPin = pinned || canPinGoal(layout, open);
  const active = isGoalActive(goal);
  const period = periodLabel(progressOf(goal));
  const notice = goal.completed ? null : noticeOf(planner, goal);

  const pin = () => {
    todayStore.set(pinGoal(layout, goal.id, !pinned, open));
    showToast(pinned ? 'Removed from Today' : 'Pinned to Today');
  };

  return (
    <header className="card goal goal-head">
      <Link
        className="add"
        to={goal.completed ? PATHS.completedGoals : PATHS.goals}
      >
        <Icon name="chevron-left" />
        {goal.completed ? 'Completed goals' : 'All goals'}
      </Link>
      <h1>{goal.title}</h1>
      {goal.why && <p className="hand">{goal.why}</p>}
      {isCourse(goal.id) && (
        <div className="goal-actions goal-course">
          <Link className="btn" to={PATHS.course}>
            <Icon name="clipboard-check" />
            Open course
          </Link>
          {texts ? (
            <Link className="btn soft" to={PATHS.goalReading}>
              <Icon name="book-open" />
              Reading materials
            </Link>
          ) : (
            <CourseText
              id={goal.id}
              name={goal.title}
              label="Read the program"
            />
          )}
        </div>
      )}
      <GoalBar planner={planner} goal={goal} />
      <p
        className="goal-due"
        data-late={(active && (goal.due ?? today) < today) || undefined}
      >
        {[
          goal.due ? `By ${fullDate(goal.due)}` : `During ${goal.year}`,
          period,
          goal.paused && 'Paused',
        ]
          .filter(Boolean)
          .join('. ')}
      </p>
      {goal.completed?.result && (
        <p className="goal-result">{goal.completed.result}</p>
      )}
      {notice && (
        <p className="box goal-notice" role="note">
          {notice}
        </p>
      )}
      <div className="goal-actions">
        {goal.completed ? (
          <button
            type="button"
            className="btn"
            onClick={() =>
              changeWithUndo(
                (p) => reopenGoal(p, goal.id),
                `“${goal.title}” is active again`,
              )
            }
          >
            Reopen
          </button>
        ) : (
          <button
            type="button"
            className={isCourse(goal.id) ? 'btn soft' : 'btn'}
            onClick={() => setCompleting(true)}
          >
            Complete
          </button>
        )}
        <button type="button" className="btn soft" onClick={onEdit}>
          Edit
        </button>
        {active && (
          <button
            type="button"
            className="btn soft"
            aria-pressed={pinned}
            disabled={!canPin}
            title={canPin ? undefined : `${MAX_GOALS} goals are pinned already`}
            onClick={pin}
          >
            {pinned ? 'Unpin from Today' : 'Pin to Today'}
          </button>
        )}
        {!goal.completed && (
          <button
            type="button"
            className="btn soft"
            onClick={() =>
              changePlanner((p) => pauseGoal(p, goal.id, !goal.paused))
            }
          >
            {goal.paused ? 'Resume' : 'Pause'}
          </button>
        )}
      </div>
      {active && !canPin && (
        <p className="muted">
          Today shows up to {MAX_GOALS} goals. Unpin one to make room.
        </p>
      )}
      {completing && (
        <CompleteDialog
          goal={goal}
          planner={planner}
          today={today}
          onClose={() => setCompleting(false)}
        />
      )}
    </header>
  );
}
