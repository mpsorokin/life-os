import { PageNavigation } from '@/shared/ui/index.ts';
import type { ReactNode } from 'react';
import { useOutletContext } from 'react-router';
import type { Planner } from '@/entities/planner/index.ts';
import { PlannerTabs } from './PlannerTabs.tsx';
import { WorkTabs } from './WorkTabs.tsx';

interface Props {
  planner: Planner;
  title: string;
  action?: ReactNode;
  about?: ReactNode;
  children?: ReactNode;
  focusable?: boolean;
  work?: boolean;
  noPrint?: boolean;
}

// A title and its action, the same navigation on every page, then local controls.
export function PlannerHead({
  planner,
  title,
  action,
  about,
  children,
  focusable,
  work,
  noPrint,
}: Props) {
  const context = useOutletContext<{ plannerNotice?: ReactNode } | null>();
  return (
    <>
      <header className="planner-head" data-noprint={noPrint ? '' : undefined}>
        <div className="planner-heading">
          <h1 title={title} tabIndex={focusable ? -1 : undefined}>
            {title}
          </h1>
          {action && (
            <div className="planner-action" data-noprint="">
              {action}
            </div>
          )}
        </div>
        <PageNavigation>
          <PlannerTabs planner={planner} />
        </PageNavigation>
        <div className="planner-context">
          {work && (
            <div className="work-views" data-noprint="">
              <WorkTabs />
            </div>
          )}
          {children && (
            <div className="planner-controls" data-noprint="">
              {children}
            </div>
          )}
          {about && <p className="muted">{about}</p>}
        </div>
      </header>
      {context?.plannerNotice}
    </>
  );
}
