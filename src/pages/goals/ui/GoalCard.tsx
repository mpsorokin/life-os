import { Link } from 'react-router';
import {
  goalShare,
  nextPart,
  planOfPart,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { PlanButtons } from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { color, Icon, IconButton } from '@/shared/ui/index.ts';
import GoalBar from './GoalBar.tsx';

interface Props {
  goal: Goal;
  planner: Planner;
  today: string;
  onEdit: () => void;
}

// A goal in the overview: how far it is and what to do next
export default function GoalCard({ goal, planner, today, onEdit }: Props) {
  const share = goalShare(planner, goal);
  const next = nextPart(planner, goal);
  return (
    <section
      className="card goal goal-card tinted"
      aria-label={goal.title}
      style={color(goal.color)}
    >
      <div className="card-top">
        <div className="tile-symbol">
          <Icon name="target" />
        </div>
        <div className="goal-title">
          <h2>
            <Link to={pathTo.goal(goal.id)}>{goal.title}</Link>
          </h2>
          {goal.why && <p className="row-note">{goal.why}</p>}
        </div>
        <IconButton
          icon="pencil"
          label={`Edit: ${goal.title}`}
          onClick={onEdit}
        />
      </div>
      <div className="goal-progress">
        <GoalBar planner={planner} goal={goal} />
        <p
          className="goal-due"
          data-late={(goal.due ?? today) < today || undefined}
        >
          <Icon name="calendar-days" />
          {goal.due ? `By ${fullDate(goal.due)}` : `During ${goal.year}`}
        </p>
      </div>
      {goal.paused ? null : share === 1 ? (
        <p className="goal-next">
          Everything is done.{' '}
          <Link to={pathTo.goal(goal.id)}>Open it to complete</Link>
        </p>
      ) : next ? (
        <div className="goal-next">
          <p>
            <small>Next step{next.of && `, ${next.of}`}</small>
            <b>{next.text}</b>
            {next.waits.length > 0 && (
              <small>First: {next.waits.join(', ')}</small>
            )}
          </p>
          {next.waits.length === 0 && (
            <PlanButtons
              planner={planner}
              item={planOfPart(next)}
              today={today}
            />
          )}
        </div>
      ) : (
        <p className="goal-next">
          <Link to={pathTo.goal(goal.id)}>Add the first step</Link>
        </p>
      )}
    </section>
  );
}
