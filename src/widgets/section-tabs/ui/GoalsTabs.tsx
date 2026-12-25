import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

export function GoalsTabs() {
  return (
    <nav className="segment" aria-label="Goals view">
      <NavLink to={PATHS.goals} end>
        Overview
      </NavLink>
      <NavLink to={PATHS.roadmaps}>Roadmaps</NavLink>
    </nav>
  );
}
