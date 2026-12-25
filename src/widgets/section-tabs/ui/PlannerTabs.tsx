import { NavLink, useLocation } from 'react-router';
import { inboxTasks, type Planner } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import './plannerTabs.css';

const SCALES = [
  { to: PATHS.planner, label: 'Days' },
  { to: PATHS.hours, label: 'Hours' },
  { to: PATHS.month, label: 'Month' },
  { to: PATHS.year, label: 'Year' },
];

// The scales of the plan and the inbox. The selected day goes along with the link.
export function PlannerTabs({ planner }: { planner: Planner }) {
  const { search } = useLocation();
  const waiting = inboxTasks(planner).length;
  return (
    <>
      <nav className="segment" aria-label="Planner view">
        {SCALES.map(({ to, label }) => (
          <NavLink key={to} end to={{ pathname: to, search }}>
            {label}
          </NavLink>
        ))}
      </nav>
      <NavLink
        className="inbox-link"
        to={{ pathname: PATHS.inbox, search }}
        aria-label={
          waiting > 0 ? `Inbox, ${counted(waiting, 'open task')}` : 'Inbox'
        }
      >
        <Icon name="inbox" />
        <span>Inbox</span>
        {waiting > 0 && <b>{waiting}</b>}
      </NavLink>
    </>
  );
}
