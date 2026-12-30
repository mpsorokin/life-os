import { courseStore } from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { SectionTabs } from './SectionTabs.tsx';

const TABS = [
  [PATHS.goals, 'Overview'],
  [PATHS.roadmaps, 'Roadmaps'],
  [PATHS.course, 'Python'],
  [PATHS.milestones, 'Milestones'],
  [PATHS.completedGoals, 'Completed'],
] as const;

export function GoalsTabs() {
  const { plan } = useStoredValue(courseStore);
  return (
    <SectionTabs
      label="Goals view"
      tabs={plan ? TABS : TABS.filter(([to]) => to !== PATHS.course)}
    />
  );
}
