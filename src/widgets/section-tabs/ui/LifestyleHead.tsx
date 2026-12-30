import type { ReactNode } from 'react';
import { LifestyleTabs } from './LifestyleTabs.tsx';
import './lifestyleHead.css';

interface Props {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  noPrint?: boolean;
}

// Keep the section switcher in the same slot even when a page has extra actions.
export function LifestyleHead({ title, action, children, noPrint }: Props) {
  return (
    <header className="lifestyle-head" data-noprint={noPrint ? '' : undefined}>
      <div className="lifestyle-heading">
        <h1>{title}</h1>
        {action && <div data-noprint="">{action}</div>}
      </div>
      <div className="lifestyle-views" data-noprint="">
        <LifestyleTabs />
      </div>
      <div className="lifestyle-controls" data-noprint="">
        {children}
      </div>
    </header>
  );
}
