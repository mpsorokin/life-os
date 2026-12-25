// How dates and times are written, whose clock the planner follows and when its
// day ends.
// Labels read this while rendering, so RootLayout draws the pages anew when it changes.
import { oneOf, readFields } from '../readFields.ts';
import { storedValue } from '../storage.ts';

export interface Formats {
  clock: '24' | '12';
  date: 'day' | 'month'; // what goes first: “24 December” or “December 24”
  zone: string | null; // a name like Europe/Bucharest, null: as on the device
  dayEnds: number; // minutes after midnight: until then it is still the day before
}

export const DAY_ENDS = [0, 60, 120, 180, 240, 300, 360];

export const DEFAULT_FORMATS: Formats = {
  clock: '24',
  date: 'day',
  zone: null,
  dayEnds: 0,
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
    dayEnds: oneOf(...DAY_ENDS),
  }),
);

export const deviceZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;
