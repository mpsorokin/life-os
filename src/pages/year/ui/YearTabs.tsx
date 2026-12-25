import { NavLink } from 'react-router';

export default function YearTabs() {
  return (
    <nav className="segment" aria-label="Year view">
      <NavLink to="/year" end>
        Days
      </NavLink>
      <NavLink to="/year/goals">Goals</NavLink>
    </nav>
  );
}
