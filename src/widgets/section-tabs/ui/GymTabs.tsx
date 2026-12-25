import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

export function GymTabs() {
  return (
    <nav className="segment" aria-label="Gym view">
      <NavLink to={PATHS.gym} end>
        Journal
      </NavLink>
      <NavLink to={PATHS.exercises}>Exercises</NavLink>
    </nav>
  );
}
