import { Link } from 'react-router';
import {
  changePlanner,
  milestoneParts,
  milestoneStatus,
  preparationOf,
  reachMilestone,
  type GoalMilestone,
  type Planner,
} from '@/entities/planner/index.ts';
import { PlanButtons } from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, daysBetween, fullDate } from '@/shared/lib/index.ts';
import { CheckButton, color, Icon } from '@/shared/ui/index.ts';
import { STATUS } from '../model/labels.ts';

const distance = (today: string, date: string) => {
  const days = daysBetween(today, date);
  if (days === 0) return 'today';
  return days > 0
    ? `in ${counted(days, 'day')}`
    : `${counted(-days, 'day')} ago`;
};

interface Props extends GoalMilestone {
  planner: Planner;
  today: string;
  withGoal?: boolean;
  onEdit: () => void;
}

export default function MilestoneItem(props: Props) {
  const { planner, goal, milestone, today, withGoal, onEdit } = props;
  const status = milestoneStatus(milestone, today);
  const parts = milestoneParts(planner, goal, milestone);
  const [original] = milestone.moved ?? [];
  const waits = new Set(parts.flatMap((part) => (part.done ? [] : part.waits)));
  return (
    <li
      id={milestone.id}
      tabIndex={-1}
      className="milestone tinted"
      style={color(goal.color)}
      data-status={status}
      data-done={milestone.completed !== undefined || undefined}
    >
      <CheckButton
        checked={milestone.completed !== undefined}
        label={milestone.title}
        onToggle={() =>
          changePlanner((p) =>
            reachMilestone(
              p,
              goal.id,
              milestone.id,
              milestone.completed ? undefined : today,
            ),
          )
        }
      />
      <div>
        <b>{milestone.title}</b>
        <p>
          <em>{STATUS[status]}</em>{' '}
          {milestone.completed
            ? `on ${fullDate(milestone.completed)}, planned for ${fullDate(milestone.date)}`
            : `${fullDate(milestone.date)}, ${distance(today, milestone.date)}`}
          {original && `. At first ${fullDate(original)}`}
        </p>
        {milestone.criterion && <p>{milestone.criterion}</p>}
        {parts.length > 0 && (
          <p>
            Ready: {parts.filter(({ done }) => done).length} of{' '}
            {counted(parts.length, 'step')}
            {waits.size > 0 &&
              `. To be learned first: ${[...waits].join(', ')}`}
          </p>
        )}
        {withGoal && (
          <p>
            <Link to={pathTo.goal(goal.id)}>{goal.title}</Link>
            {goal.paused && ', paused'}
          </p>
        )}
        {!milestone.completed && !goal.completed && !goal.paused && (
          <PlanButtons
            planner={planner}
            item={preparationOf(planner, goal, milestone)}
            today={today}
          />
        )}
      </div>
      <button
        type="button"
        className="icon-button"
        aria-label={`Edit: ${milestone.title}`}
        onClick={onEdit}
      >
        <Icon name="pencil" />
      </button>
    </li>
  );
}
