import { Link } from 'react-router';
import {
  changeWithUndo,
  isGoalActive,
  reopenGoal,
  usePlanner,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { color, EmptyCard } from '@/shared/ui/index.ts';
import { GoalsHead } from '@/widgets/section-tabs/index.ts';
import GoalBar from './GoalBar.tsx';

export default function Completed() {
  const planner = usePlanner(useToday());
  const active = planner.goals.filter(isGoalActive);
  const goals = planner.goals
    .filter(({ completed }) => completed)
    .sort((a, b) =>
      (b.completed?.date ?? '').localeCompare(a.completed?.date ?? ''),
    );
  return (
    <>
      <GoalsHead title="Completed goals">
        {goals.length > 0 && (
          <p className="muted">Reopen a goal to work on it again.</p>
        )}
      </GoalsHead>
      {goals.length === 0 && (
        <div className="goal-archive">
          <EmptyCard icon="flag">
            <strong>No completed goals yet</strong>
            When you complete a goal, its results and history appear here.
            <Link to={PATHS.goals} className="btn">
              {active.length > 0 ? 'View active goals' : 'Go to goals'}
            </Link>
          </EmptyCard>
          {active.length > 0 && (
            <section className="card" aria-label="In progress">
              <h2>In progress</h2>
              {active.map((goal) => (
                <Link
                  key={goal.id}
                  to={pathTo.goal(goal.id)}
                  className="tinted"
                  style={color(goal.color)}
                >
                  <b>{goal.title}</b>
                  <GoalBar planner={planner} goal={goal} />
                </Link>
              ))}
            </section>
          )}
        </div>
      )}
      <div className="goals">
        {goals.map((goal) => (
          <section
            key={goal.id}
            className="card goal tinted"
            aria-label={goal.title}
            style={color(goal.color)}
          >
            <h2>
              <Link to={pathTo.goal(goal.id)}>{goal.title}</Link>
            </h2>
            <GoalBar planner={planner} goal={goal} />
            {goal.completed?.result && (
              <p className="goal-result">{goal.completed.result}</p>
            )}
            <div className="goal-actions">
              <Link className="btn soft" to={pathTo.goal(goal.id, 'history')}>
                Open history
              </Link>
              <button
                type="button"
                className="btn soft"
                aria-label={`Reopen: ${goal.title}`}
                onClick={() =>
                  changeWithUndo(
                    (p) => reopenGoal(p, goal.id),
                    `“${goal.title}” is active again`,
                  )
                }
              >
                Reopen
              </button>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
