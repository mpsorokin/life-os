import { Link } from 'react-router';
import { pathTo } from '@/shared/config/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { milestonesOn } from '../model/growth/milestones.ts';
import type { Planner } from '../model/types.ts';
import './milestoneMarks.css';

// Milestones of a day in the calendars. Each leads to its goal.
export function MilestoneMarks(props: { planner: Planner; day: string }) {
  return milestonesOn(props.planner, props.day).map(({ goal, milestone }) => (
    <Link
      key={milestone.id}
      className="milestone-mark tinted"
      style={color(goal.color)}
      to={pathTo.goal(goal.id, milestone.id)}
      draggable={false}
      title={`${milestone.title}, ${goal.title}`}
      aria-label={`Milestone: ${milestone.title}`}
      data-done={milestone.completed !== undefined || undefined}
    >
      <Icon name="target" />
      <span>{milestone.title}</span>
    </Link>
  ));
}
