import { NavLink } from 'react-router';

export function GoalsTabs() {
  return (
    <nav className="segment" aria-label="Goals view">
      <NavLink to="/goals" end>
        Overview
      </NavLink>
      <NavLink to="/goals/roadmaps">Roadmaps</NavLink>
    </nav>
  );
}
