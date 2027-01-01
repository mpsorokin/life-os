import { Link } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';
import { PageNavigation } from '@/shared/ui/index.ts';
import type { ReactNode } from 'react';
import { LifestyleTabs } from './LifestyleTabs.tsx';
import './lifestyleHead.css';

interface Props {
  gym?: boolean;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  noPrint?: boolean;
}

// Keep the section switcher in the same slot even when a page has extra actions.
export function LifestyleHead({
  title,
  action,
  children,
  noPrint,
  gym,
}: Props) {
  return (
    <header className="lifestyle-head" data-noprint={noPrint ? '' : undefined}>
      <div className="lifestyle-heading">
        {gym && (
          <Link to={PATHS.habits} className="parent-link">
            ‹ Lifestyle
          </Link>
        )}
        <h1>{title}</h1>
        {action && <div data-noprint="">{action}</div>}
      </div>
      <PageNavigation>
        <div className="lifestyle-views" data-noprint="">
          {gym ? children : <LifestyleTabs />}
        </div>
      </PageNavigation>
      {!gym && (
        <div className="lifestyle-controls" data-noprint="">
          {children}
        </div>
      )}
    </header>
  );
}
