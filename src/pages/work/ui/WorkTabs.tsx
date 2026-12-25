import { NavLink } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

export default function WorkTabs() {
  return (
    <nav className="segment" aria-label="Work view">
      <NavLink to={PATHS.work} end>
        Board
      </NavLink>
      <NavLink to={PATHS.projects}>Projects</NavLink>
      <NavLink to={PATHS.time}>Time</NavLink>
      <NavLink to={PATHS.invoices}>Invoices</NavLink>
    </nav>
  );
}
