// All settings as they stand in the open dialog. Nothing changes in the planner
// until Save, so closing the dialog is enough to go back.
import { accentStore, DEFAULT_ACCENT, type Accent } from '@/app/accent.ts';
import { DEFAULT_LOOK, lookStore, type Look } from '@/app/look.ts';
import { themeStore, type Theme } from '@/app/theme.ts';
import {
  calendarStore,
  hoursError,
  notificationsError,
  notificationStore,
  planError,
  profileStore,
  todayStore,
  type CalendarSettings,
  type NotificationSettings,
  type Profile,
  type TodayLayout,
} from '@/entities/account/index.ts';
import { courseStore, type CourseSettings } from '@/entities/planner/index.ts';
import {
  focusSettings,
  lengthsError,
  saveFocusSettings,
  type FocusSettings,
} from '@/features/focus-timer/index.ts';
import {
  formatsStore,
  isSame,
  type DeviceValue,
  type Formats,
} from '@/shared/lib/index.ts';

export interface Draft {
  profile: Profile;
  formats: Formats;
  theme: Theme;
  accent: Accent;
  look: Look;
  calendar: CalendarSettings;
  focus: FocusSettings;
  notifications: NotificationSettings;
  course: CourseSettings;
  today: TodayLayout; // changed on Today itself, here only for the backup
}

// Where each part is stored. A backup holds all of them (src/app/backup).
export const SETTINGS_STORES: { [K in keyof Draft]: DeviceValue<Draft[K]> } = {
  profile: profileStore,
  formats: formatsStore,
  theme: themeStore,
  accent: accentStore,
  look: lookStore,
  calendar: calendarStore,
  focus: focusSettings,
  notifications: notificationStore,
  course: courseStore,
  today: todayStore,
};

// What a section of the settings gets
export interface SectionProps {
  draft: Draft;
  // A function gets the latest draft: it may have changed while something loaded
  patch: (change: Partial<Draft> | ((draft: Draft) => Partial<Draft>)) => void;
  onBusy: (busy: boolean) => void; // Save waits
}

export const DEFAULT_APPEARANCE = {
  theme: 'auto',
  accent: DEFAULT_ACCENT,
  look: DEFAULT_LOOK,
} satisfies Partial<Draft>;

type SettingsStore = (typeof SETTINGS_STORES)[keyof Draft];

// Every part of the settings, taken from its store in the same way
export const draftFrom = (
  read: (store: SettingsStore, key: string) => unknown,
): Draft =>
  Object.fromEntries(
    Object.entries(SETTINGS_STORES).map(([key, store]) => [
      key,
      read(store, key),
    ]),
  ) as unknown as Draft;

export const readDraft = () => draftFrom((store) => store.get());

// The same as another tab has stored them
export const writtenDraft = () => draftFrom((store) => store.written());

export const draftError = (draft: Draft): string | null =>
  hoursError(draft.calendar) ??
  planError(draft.calendar) ??
  lengthsError(draft.focus) ??
  notificationsError(draft.notifications);

// Writes only what has changed: the rest may have been changed in another tab.
export function saveDraft(draft: Draft, before: Draft): void {
  const save = <K extends keyof Draft>(
    key: K,
    set: (value: Draft[K]) => void,
  ) => {
    if (!isSame(draft[key], before[key])) set(draft[key]);
  };
  save('profile', (profile) =>
    profileStore.set({
      ...profile,
      name: profile.name.trim(),
      location: profile.location.trim(),
      message: profile.message.trim(),
    }),
  );
  save('formats', formatsStore.set);
  save('theme', themeStore.set);
  save('accent', accentStore.set);
  save('look', lookStore.set);
  save('calendar', calendarStore.set);
  save('focus', saveFocusSettings);
  save('notifications', notificationStore.set);
  save('course', courseStore.set);
}
