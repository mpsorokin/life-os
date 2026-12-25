import type { UIMatch } from 'react-router';
import type { IconName } from '@/shared/ui/index.ts';

// The menu: at the top on wide screens, at the bottom on phones.
export const SECTIONS = {
  today: { to: '/', icon: 'sun', label: 'Today' },
  planner: { to: '/planner', icon: 'calendar-days', label: 'Planner' },
  work: { to: '/work', icon: 'briefcase', label: 'Work' },
  goals: { to: '/goals', icon: 'target', label: 'Goals' },
  lifestyle: { to: '/lifestyle/habits', icon: 'heart', label: 'Lifestyle' },
} satisfies Record<string, { to: string; icon: IconName; label: string }>;

export type Section = keyof typeof SECTIONS;

// Every route in router.tsx names the section to highlight in its `handle`.
export const inSection = (section: Section) => ({ handle: { section } });

export const sectionOf = (matches: UIMatch[]): unknown =>
  matches
    .map(({ handle }) => handle)
    .find(
      (handle): handle is { section: unknown } =>
        typeof handle === 'object' && handle !== null && 'section' in handle,
    )?.section;
