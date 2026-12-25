// All settings as they stand in the open dialog. Nothing changes in the planner
// until Save, so closing the dialog is enough to go back.
import { accentStore, DEFAULT_ACCENT, type Accent } from '@/app/accent.ts';
import { DEFAULT_LOOK, lookStore, type Look } from '@/app/look.ts';
import { themeStore, type Theme } from '@/app/theme.ts';
import {
  calendarStore,
  hoursError,
  profileStore,
  todayStore,
  type CalendarSettings,
  type Profile,
  type TodayLayout,
} from '@/entities/account/index.ts';
import {
  focusSettings,
  lengthsError,
  saveFocusSettings,
  type FocusSettings,
} from '@/features/focus-timer/index.ts';
import {
  formatsStore,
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

export const readDraft = (): Draft => ({
  profile: profileStore.get(),
  formats: formatsStore.get(),
  theme: themeStore.get(),
  accent: accentStore.get(),
  look: lookStore.get(),
  calendar: calendarStore.get(),
  focus: focusSettings.get(),
  today: todayStore.get(),
});

// The same as another tab has stored them
export const writtenDraft = (): Draft => ({
  profile: profileStore.written(),
  formats: formatsStore.written(),
  theme: themeStore.written(),
  accent: accentStore.written(),
  look: lookStore.written(),
  calendar: calendarStore.written(),
  focus: focusSettings.written(),
  today: todayStore.written(),
});

export const isSame = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

export const draftError = ({ calendar, focus }: Draft): string | null =>
  hoursError(calendar) ?? lengthsError(focus);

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
}
