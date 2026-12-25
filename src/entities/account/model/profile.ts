// The user of the planner. There is no sign-in: this stays on the device.
import { isText, oneOf, readFields, storedValue } from '@/shared/lib/index.ts';

export type WeightUnit = 'kg' | 'lb';

export interface Profile {
  name: string;
  photo: string | null; // a small picture as a data: address
  location: string; // only a caption
  message: string; // shown on Today instead of the number of tasks left
  units: WeightUnit;
  currency: 'USD' | 'EUR' | null; // for new projects, null: as in the last one
}

export const DEFAULT_PROFILE: Profile = {
  name: '',
  photo: null,
  location: '',
  message: '',
  units: 'kg',
  currency: null,
};

export const readProfile = (raw: unknown): Profile =>
  readFields(raw, DEFAULT_PROFILE, {
    name: isText,
    photo: (value) =>
      value === null ||
      (typeof value === 'string' && value.startsWith('data:image/')),
    location: isText,
    message: isText,
    units: oneOf('kg', 'lb'),
    currency: oneOf('USD', 'EUR', null),
  });

export const profileStore = storedValue('profile', readProfile);

// “Alex Morgan” → “AM”
export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
