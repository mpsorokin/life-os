import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import './gymTabs.css';

export function GymTabs() {
  return (
    <nav className="segment gym-tabs" aria-label="Gym view">
      <NavLink to={PATHS.gym} end>
        Journal
      </NavLink>
      <NavLink to={PATHS.exercises}>Exercises</NavLink>
      <NavLink to={PATHS.workoutTemplates}>Templates</NavLink>
    </nav>
  );
}
