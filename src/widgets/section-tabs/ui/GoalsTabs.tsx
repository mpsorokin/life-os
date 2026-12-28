import { PATHS } from '@/shared/config/index.ts';
import { SectionTabs } from './SectionTabs.tsx';

const TABS = [
  [PATHS.goals, 'Overview'],
  [PATHS.roadmaps, 'Roadmaps'],
  [PATHS.milestones, 'Milestones'],
  [PATHS.completedGoals, 'Completed'],
] as const;

export const GoalsTabs = () => <SectionTabs label="Goals view" tabs={TABS} />;
