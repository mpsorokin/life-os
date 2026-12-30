import { NavLink } from 'react-router';
import { inboxTasks, type Planner } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { usePlannerLink } from './usePlannerLink.ts';
import './plannerTabs.css';

const SCALES = [
  { to: PATHS.planner, label: 'Days' },
  { to: PATHS.hours, label: 'Hours' },
  { to: PATHS.month, label: 'Month' },
  { to: PATHS.year, label: 'Year' },
];

export function PlannerTabs({ planner }: { planner: Planner }) {
  const link = usePlannerLink();
  const waiting = inboxTasks(planner).length;
  return (
    <nav className="planner-tabs" aria-label="Planner view" data-noprint="">
      <div className="segment planner-scales">
        {SCALES.map(({ to, label }) => (
          <NavLink key={to} end to={link(to)}>
            {label}
          </NavLink>
        ))}
      </div>
      <div className="segment planner-links">
        <NavLink to={link(PATHS.work)}>
          <Icon name="briefcase" />
          <span>Work</span>
        </NavLink>
        <NavLink
          to={link(PATHS.inbox)}
          aria-label={
            waiting > 0 ? `Inbox, ${counted(waiting, 'open task')}` : 'Inbox'
          }
        >
          <Icon name="inbox" />
          <span>Inbox</span>
          {waiting > 0 && <b>{waiting > 99 ? '99+' : waiting}</b>}
        </NavLink>
        <NavLink to={link(PATHS.review)} aria-label="Weekly review">
          <Icon name="clipboard-check" />
          <span>Review</span>
        </NavLink>
        <NavLink to={link(PATHS.templates)}>
          <Icon name="file-text" />
          <span>Templates</span>
        </NavLink>
      </div>
    </nav>
  );
}
