import type { IconName } from '@/shared/ui/index.ts';

export const SETTINGS = {
  profile: { icon: 'user', label: 'My profile' },
  appearance: { icon: 'palette', label: 'Appearance' },
  calendar: { icon: 'calendar-days', label: 'Calendar' },
  focus: { icon: 'timer', label: 'Focus' },
  notifications: { icon: 'bell', label: 'Notifications' },
  course: { icon: 'book-open', label: 'Python course' },
  data: { icon: 'database', label: 'Data and backup' },
  shortcuts: { icon: 'keyboard', label: 'Keyboard shortcuts' },
  about: { icon: 'info', label: 'About Life OS' },
} satisfies Record<string, { icon: IconName; label: string }>;

export type SectionId = keyof typeof SETTINGS;

export const SECTION_IDS = Object.keys(SETTINGS) as SectionId[];
