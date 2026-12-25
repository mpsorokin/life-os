import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

export function LifestyleTabs() {
  return (
    <nav className="segment" aria-label="Lifestyle view">
      <NavLink to={PATHS.habits}>Habits</NavLink>
      <NavLink to={PATHS.gym}>Gym</NavLink>
      <NavLink to={PATHS.weight}>Weight</NavLink>
    </nav>
  );
}
