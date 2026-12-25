import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import './goalsTabs.css';

export function GoalsTabs() {
  return (
    <nav className="segment goals-tabs" aria-label="Goals view">
      <NavLink to={PATHS.goals} end>
        Overview
      </NavLink>
      <NavLink to={PATHS.roadmaps}>Roadmaps</NavLink>
      <NavLink to={PATHS.milestones}>Milestones</NavLink>
      <NavLink to={PATHS.completedGoals}>Completed</NavLink>
    </nav>
  );
}
