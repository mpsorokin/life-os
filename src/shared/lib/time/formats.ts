// How dates and times are written, and whose clock the planner follows.
// Labels read this while rendering, so RootLayout draws the pages anew when it changes.
import { oneOf, readFields } from '../readFields.ts';
import { storedValue } from '../storage.ts';

export interface Formats {
  clock: '24' | '12';
  date: 'day' | 'month'; // what goes first: “24 December” or “December 24”
  zone: string | null; // a name like Europe/Bucharest, null: as on the device
}

export const DEFAULT_FORMATS: Formats = {
  clock: '24',
  date: 'day',
  zone: null,
};

const isZone = (zone: unknown) => {
  if (zone === null) return true;
  if (typeof zone !== 'string') return false;
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: zone }));
  } catch {
    return false; // this browser does not know it
  }
};

export const formatsStore = storedValue<Formats>('formats', (raw) =>
  readFields(raw, DEFAULT_FORMATS, {
    clock: oneOf('24', '12'),
    date: oneOf('day', 'month'),
    zone: isZone,
  }),
);

export const deviceZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;
