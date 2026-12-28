import { PATHS } from '@/shared/config/index.ts';
import { SectionTabs } from './SectionTabs.tsx';

const TABS = [
  [PATHS.gym, 'Journal'],
  [PATHS.exercises, 'Exercises'],
  [PATHS.workoutTemplates, 'Templates'],
] as const;

export const GymTabs = () => <SectionTabs label="Gym view" tabs={TABS} />;
