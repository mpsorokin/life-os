import { NavLink } from 'react-router';

export function LifestyleTabs() {
  return (
    <nav className="segment" aria-label="Lifestyle view">
      <NavLink to="/lifestyle/habits">Habits</NavLink>
      <NavLink to="/lifestyle/gym">Gym</NavLink>
      <NavLink to="/lifestyle/weight">Weight</NavLink>
    </nav>
  );
}
