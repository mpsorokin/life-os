// Files of the old gym tracker: lists of workouts and of weights that know only the
// day. Nothing is guessed: a file with anything unexpected in it is not used at all.
import { isDay, isRecord } from '@/shared/lib/index.ts';
import { nameKey, tidyName } from '../growth/catalogue.ts';
import type { Workout, WorkoutSet } from '../types.ts';

export interface FoundItem {
  name: string; // as in the file
  sets: Pick<WorkoutSet, 'reps' | 'loadKg'>[];
}
export interface FoundWorkout {
  key: string;
  date: string;
  items: FoundItem[];
}
export interface GymFile {
  name: string;
  workouts: FoundWorkout[];
  weights: { date: string; kg: number }[];
  gaps: string[]; // exercises and workouts without a set, they are left out
  errors: string[];
}

/* The key of a workout */

// Two numbers of 32 bits (cyrb53). The day stands beside it, so it only has to tell
// apart the workouts of one day.
function hashOf(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a =
    Math.imul(a ^ (a >>> 16), 2246822507) ^
    Math.imul(b ^ (b >>> 13), 3266489909);
  b =
    Math.imul(b ^ (b >>> 16), 2246822507) ^
    Math.imul(a ^ (a >>> 13), 3266489909);
  return [a, b].map((n) => (n >>> 0).toString(36)).join('-');
}

// The same for the same day, names and numbers in the same order, whatever the file is
// called. A weight that is not there is null and not 0. Workouts on devices keep these
// keys, so the way they are made never changes.
export const sourceKey = (date: string, items: FoundItem[]) =>
  `${date}:${hashOf(
    JSON.stringify(
      items.map(({ name, sets }) => [
        nameKey(name),
        sets.map(({ reps, loadKg }) => [reps, loadKg]),
      ]),
    ),
  )}`;

// What the key would be if a stored workout came from a file
export const contentKey = ({ date, items }: Workout) =>
  sourceKey(
    date,
    items.map(({ exercise, sets }) => ({ name: exercise, sets })),
  );

/* Reading */

const MAX_REPS = 999;
const MAX_LOAD = 1000;
const BODY_KG = [20, 400] as const;

const isWithin = (raw: unknown, from: number, to: number): raw is number =>
  typeof raw === 'number' && raw >= from && raw <= to;

// A field that is not known may change the meaning of the others: units, a status.
export const strange = (raw: Record<string, unknown>, known: string[]) => {
  const field = Object.keys(raw).find((key) => !known.includes(key));
  return field === undefined
    ? null
    : `has a field “${field}” that the planner does not know`;
};

// The set, or what is wrong with it
function readSet(raw: unknown): FoundItem['sets'][number] | string {
  if (!isRecord(raw)) return 'is not a set';
  const wrong = strange(raw, ['reps', 'weight']);
  if (wrong) return wrong;
  const { reps, weight = null } = raw;
  if (!isWithin(reps, 1, MAX_REPS) || !Number.isInteger(reps))
    return `has to have a whole number of reps from 1 to ${MAX_REPS}`;
  if (weight !== null && !isWithin(weight, 0, MAX_LOAD))
    return `has to have a weight from 0 to ${MAX_LOAD} kg, or none`;
  return { reps, loadKg: weight };
}

function readItems(raw: unknown[], where: string, file: GymFile): FoundItem[] {
  return raw.flatMap((item, i): FoundItem[] => {
    const place = `${where}, exercise ${i + 1}`;
    const fail = (text: string) => {
      file.errors.push(`${place} ${text}.`);
      return [];
    };
    if (!isRecord(item)) return fail('is not an exercise');
    const wrong = strange(item, ['name', 'sets']);
    if (wrong) return fail(wrong);
    if (typeof item.name !== 'string' || !tidyName(item.name))
      return fail('has no name');
    const name = tidyName(item.name);
    if (!Array.isArray(item.sets)) return fail(`(${name}) has no list of sets`);
    if (item.sets.length === 0) file.gaps.push(`${place} (${name})`);
    const sets: FoundItem['sets'] = [];
    for (const [j, set] of (item.sets as unknown[]).entries()) {
      const read = readSet(set);
      if (typeof read === 'string') fail(`(${name}), set ${j + 1} ${read}`);
      else sets.push(read);
    }
    return sets.length > 0 ? [{ name, sets }] : [];
  });
}

const NOT_A_LIST =
  'This is not a list of workouts or weights. A backup of this planner is restored with “Restore from a file”.';

// Reads one file. With an error in it only the errors are of use.
export function readGymFile(
  name: string,
  text: string,
  today: string,
): GymFile {
  const file: GymFile = {
    name,
    workouts: [],
    weights: [],
    gaps: [],
    errors: [],
  };
  let rows: unknown;
  try {
    rows = JSON.parse(text);
  } catch {
    file.errors.push('This is not JSON, or the file is cut short.');
    return file;
  }
  if (!Array.isArray(rows)) file.errors.push(NOT_A_LIST);
  else if (rows.length === 0) file.errors.push('The list is empty.');
  else for (const [i, row] of rows.entries()) readRow(row, i, file, today);
  return file;
}

function readRow(row: unknown, index: number, file: GymFile, today: string) {
  const place = `Entry ${index + 1}`;
  const fail = (text: string) => void file.errors.push(`${place} ${text}.`);
  if (!isRecord(row)) return fail('is not a workout or a weight');
  const { date, exercises, weight } = row;
  if (typeof date !== 'string' || !isDay(date))
    return fail('has no day in the form 2025-12-31');
  if (date > today) return fail(`is for ${date}, a day that is still ahead`);
  const isWorkout = exercises !== undefined;
  const wrong = strange(row, ['date', isWorkout ? 'exercises' : 'weight']);
  if (wrong) return fail(wrong);
  if (!isWorkout) {
    const [from, to] = BODY_KG;
    if (!isWithin(weight, from, to))
      return fail(`has to have a weight of the body from ${from} to ${to} kg`);
    file.weights.push({ date, kg: weight });
    return;
  }
  if (!Array.isArray(exercises)) return fail('has no list of exercises');
  const where = `${place} (${date})`;
  const items = readItems(exercises, where, file);
  if (items.length > 0)
    file.workouts.push({ key: sourceKey(date, items), date, items });
  else if (exercises.length === 0) file.gaps.push(where);
}
