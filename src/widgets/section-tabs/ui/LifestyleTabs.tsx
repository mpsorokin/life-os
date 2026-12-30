import { PATHS } from '@/shared/config/index.ts';
import { SectionTabs } from './SectionTabs.tsx';

const TABS = [
  [PATHS.habits, 'Habits'],
  [PATHS.gym, 'Gym'],
  [PATHS.weight, 'Weight'],
  [PATHS.nutrition, 'Nutrition'],
] as const;

export const LifestyleTabs = () => (
  <SectionTabs label="Lifestyle view" tabs={TABS} />
);
