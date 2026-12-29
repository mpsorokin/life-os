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

// The scales of the plan, the inbox, the review of a week and the templates. The
// selected day goes along with the link. `isBrief`: the review and the templates stand
// elsewhere on the page.
export function PlannerTabs({
  planner,
  isBrief,
}: {
  planner: Planner;
  isBrief?: boolean;
}) {
  const { search } = useLocation();
  const waiting = inboxTasks(planner).length;
  return (
    <>
      <nav className="segment planner-scales" aria-label="Planner view">
        {SCALES.map(({ to, label }) => (
          <NavLink key={to} end to={{ pathname: to, search }}>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="planner-links">
        <NavLink
          className="planner-link"
          to={{ pathname: PATHS.inbox, search }}
          aria-label={
            waiting > 0 ? `Inbox, ${counted(waiting, 'open task')}` : 'Inbox'
          }
        >
          <Icon name="inbox" />
          <span>Inbox</span>
          {waiting > 0 && <b>{waiting}</b>}
        </NavLink>
        {!isBrief && (
          <>
            <NavLink
              className="planner-link"
              to={{ pathname: PATHS.review, search }}
              aria-label="Weekly review"
            >
              <Icon name="clipboard-check" />
              <span>Review</span>
            </NavLink>
            <NavLink
              className="planner-link"
              to={{ pathname: PATHS.templates, search }}
              aria-label="Templates"
            >
              <Icon name="file-text" />
              <span>Templates</span>
            </NavLink>
          </>
        )}
      </div>
    </>
  );
}
