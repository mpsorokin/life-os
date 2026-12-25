// Lengths, the break and the sound. A change applies from the next session.
import {
  isBoolean,
  oneOf,
  readFields,
  storedValue,
} from '@/shared/lib/index.ts';

export interface FocusSettings {
  lengths: number[]; // minutes to choose from
  length: number; // the one chosen at first
  rest: number; // a break after a session, 0: none
  sound: boolean; // at the end of a session and of a break
}

export const DEFAULT_FOCUS: FocusSettings = {
  lengths: [25, 50, 90],
  length: 25,
  rest: 0,
  sound: false,
};

export const RESTS = [0, 5, 10, 15];
const LONGEST = 240;

export const isLength = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) >= 1 && Number(value) <= LONGEST;

const readSettings = (raw: unknown): FocusSettings => {
  const settings = readFields(raw, DEFAULT_FOCUS, {
    lengths: (value) =>
      Array.isArray(value) && value.length === 3 && value.every(isLength),
    length: isLength,
    rest: oneOf(...RESTS),
    sound: isBoolean,
  });
  const { lengths, length } = settings;
  return lengths.includes(length)
    ? settings
    : { ...settings, length: lengths[0] ?? DEFAULT_FOCUS.length };
};

export const focusSettings = storedValue('focusSettings', readSettings);

// What is wrong with the lengths, or null
export function lengthsError({ lengths }: FocusSettings): string | null {
  if (!lengths.every(isLength))
    return `A session takes from 1 to ${LONGEST} whole minutes.`;
  return new Set(lengths).size < lengths.length
    ? 'The lengths have to differ.'
    : null;
}
