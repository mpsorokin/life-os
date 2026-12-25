import { NavLink } from 'react-router';

export default function WorkTabs() {
  return (
    <nav className="segment" aria-label="Work view">
      <NavLink to="/work" end>
        Board
      </NavLink>
      <NavLink to="/work/projects">Projects</NavLink>
      <NavLink to="/work/time">Time</NavLink>
      <NavLink to="/work/invoices">Invoices</NavLink>
    </nav>
  );
}
