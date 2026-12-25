// A moment (a Date or milliseconds) ↔ the day and the minute on the user's clock.
// The clock is that of the device unless a time zone is chosen in the settings.
import { pad2, toMinutes, toTime } from './clock.ts';
import { addDays, daysBetween, fromDay, toLocalDay } from './dates.ts';
import { formatsStore } from './formats.ts';
import type { Span } from './spans.ts';

export const DAY = 24 * 60; // minutes on the clock, not always a real day

type Zone = string | null;
const chosen = (): Zone => formatsStore.get().zone;

const clocks = new Map<string, Intl.DateTimeFormat>();
function clockIn(zone: string): Intl.DateTimeFormat {
  const known = clocks.get(zone);
  if (known) return known;
  const made = new Intl.DateTimeFormat('en', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  });
  clocks.set(zone, made);
  return made;
}

function onClock(moment: Date | number, zone: Zone) {
  if (!zone) {
    const d = new Date(moment);
    return { day: toLocalDay(d), minute: d.getHours() * 60 + d.getMinutes() };
  }
  const parts = clockIn(zone).formatToParts(moment);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  return {
    day: `${part('year')}-${pad2(part('month'))}-${pad2(part('day'))}`,
    minute: part('hour') * 60 + part('minute'),
  };
}

export const toDay = (moment: Date | number, zone = chosen()) =>
  onClock(moment, zone).day;

export const minuteOf = (moment: Date | number, zone = chosen()) =>
  onClock(moment, zone).minute;

export const clockOf = (moment: Date | number, zone = chosen()) =>
  toTime(minuteOf(moment, zone));

// A day and a minute from its midnight → milliseconds. A time that the clock
// skips in spring moves an hour later, as Date does.
export function momentAt(day: string, minute: number, zone = chosen()): number {
  const midnight = fromDay(day);
  if (!zone) return midnight.setHours(0, minute);
  const asUtc = (d: Date, m: number) =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 0, m);
  const wanted = asUtc(midnight, minute);
  // How far the clock of the zone is ahead of UTC at a moment
  const ahead = (moment: number) => {
    const shown = onClock(moment, zone);
    return asUtc(fromDay(shown.day), shown.minute) - moment;
  };
  // The first guess may fall on the other side of a clock change.
  return wanted - ahead(wanted - ahead(wanted));
}

/* The day of the plan */

// The user's day may end after midnight: at 00:30 it is still the plan of the
// evening. Meetings, deadlines and tracked time keep their real dates, toDay().
export function planDay(moment: Date | number): string {
  const { day, minute } = onClock(moment, chosen());
  return minute < formatsStore.get().dayEnds ? addDays(day, -1) : day;
}

// Whether a time belongs to the night after a day and not to its morning
export const isNight = (time: string | null): time is string =>
  Boolean(time) && toMinutes(time ?? '') < formatsStore.get().dayEnds;

// From one end of a day to the next, in minutes from its midnight
export function dayWindow(): Span {
  const { dayEnds } = formatsStore.get();
  return { start: dayEnds, end: DAY + dayEnds };
}

// Minutes on the clock from the midnight of a day: 00:30 of the next one is 1470
export const minuteIn = (day: string, moment: Date | number) =>
  daysBetween(day, toDay(moment)) * DAY + minuteOf(moment);
