import { PATHS } from '@/shared/config/index.ts';
import { SectionTabs } from './SectionTabs.tsx';
import { usePlannerLink } from './usePlannerLink.ts';

const TABS = [
  [PATHS.work, 'Board'],
  [PATHS.projects, 'Projects'],
  [PATHS.time, 'Time'],
  [PATHS.invoices, 'Invoices'],
] as const;

export function WorkTabs() {
  const link = usePlannerLink();
  return (
    <SectionTabs
      label="Work view"
      tabs={TABS.map(([path, label]) => [link(path), label])}
    />
  );
}
