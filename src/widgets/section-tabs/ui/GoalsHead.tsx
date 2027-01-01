import { PageNavigation } from '@/shared/ui/index.ts';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { courseStore } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { SectionTabs } from './SectionTabs.tsx';
import './goalsHead.css';

const TABS = [
  [PATHS.goals, 'Overview'],
  [PATHS.roadmaps, 'Roadmaps'],
  [PATHS.course, 'Python'],
  [PATHS.milestones, 'Milestones'],
  [PATHS.completedGoals, 'Completed'],
] as const;

export function GoalsNavigation() {
  const { plan } = useStoredValue(courseStore);
  return (
    <PageNavigation>
      <div className="goals-views" data-noprint="">
        <SectionTabs
          label="Goals view"
          tabs={plan ? TABS : TABS.filter(([to]) => to !== PATHS.course)}
        />
      </div>
    </PageNavigation>
  );
}

interface Props {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

// Keep page-specific controls out of the navigation row on small screens.
export function GoalsHead({ title, action, children }: Props) {
  const controls = useRef<HTMLDivElement>(null);

  // A deep link may select a year or roadmap beyond the end of the visible strip.
  useLayoutEffect(() => {
    const active = controls.current?.querySelector<HTMLElement>(
      '[aria-pressed="true"]',
    );
    const strip = active?.parentElement;
    if (!active || !strip) return;
    const reveal = () => {
      const left = active.offsetLeft - 4;
      const right = active.offsetLeft + active.offsetWidth + 4;
      if (left < strip.scrollLeft) strip.scrollLeft = left;
      else if (right > strip.scrollLeft + strip.clientWidth)
        strip.scrollLeft = right - strip.clientWidth;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    observer.observe(active);
    return () => observer.disconnect();
  }, [children]);

  return (
    <header className="goals-head">
      <div className="goals-title">
        <h1>{title}</h1>
        {action && <div data-noprint="">{action}</div>}
      </div>
      <GoalsNavigation />
      <div className="goals-controls" ref={controls} data-noprint="">
        {children}
      </div>
    </header>
  );
}
