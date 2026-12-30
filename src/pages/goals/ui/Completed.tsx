import { Link } from 'react-router';
import {
  changeWithUndo,
  reopenGoal,
  usePlanner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { color, EmptyCard } from '@/shared/ui/index.ts';
import { GoalsHead } from '@/widgets/section-tabs/index.ts';
import GoalBar from './GoalBar.tsx';

export default function Completed() {
  const planner = usePlanner(useToday());
  const goals = planner.goals
    .filter(({ completed }) => completed)
    .sort((a, b) =>
      (b.completed?.date ?? '').localeCompare(a.completed?.date ?? ''),
    );
  return (
    <>
      <GoalsHead title="Completed goals">
        <p className="muted">Reopen a goal to work on it again.</p>
      </GoalsHead>
      {goals.length === 0 && (
        <EmptyCard icon="flag">
          Nothing here yet. A goal comes here when you complete it on its page.
        </EmptyCard>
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
