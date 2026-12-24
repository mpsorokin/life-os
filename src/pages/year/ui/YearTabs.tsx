import { NavLink } from 'react-router';

export default function YearTabs() {
  return (
    <nav className="segment" aria-label="Вид года">
      <NavLink to="/year" end>
        Дни
      </NavLink>
      <NavLink to="/year/goals">Цели</NavLink>
    </nav>
  );
}
