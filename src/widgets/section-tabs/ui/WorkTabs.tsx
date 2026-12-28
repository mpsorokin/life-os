import { PATHS } from '@/shared/config/index.ts';
import { SectionTabs } from './SectionTabs.tsx';

const TABS = [
  [PATHS.work, 'Board'],
  [PATHS.projects, 'Projects'],
  [PATHS.time, 'Time'],
  [PATHS.invoices, 'Invoices'],
] as const;

export const WorkTabs = () => <SectionTabs label="Work view" tabs={TABS} />;
