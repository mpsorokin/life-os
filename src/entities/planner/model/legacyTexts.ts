// Before 0.7 the built-in texts were not in English, and they were stored with the
// user's data. They are recognised by id: the old text of a built-in habit, skill or
// example entry is replaced with the current one wherever it occurs.
import { addDays } from '@/shared/lib/index.ts';
import { DEFAULT_COLUMNS } from './board.ts';
import { DAYS, examplePlanner } from './example.ts';
import type { Planner } from './types.ts';

const CYRILLIC = /\p{Script=Cyrillic}/u;

const skillsOf = (planner: Planner) => planner.trees.flatMap((t) => t.skills);

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null;

const idOf = (raw: unknown) => (isRecord(raw) ? raw.id : undefined);

// Walks both values side by side and collects “old text → current text”.
function collect(old: unknown, now: unknown, texts: Map<string, string>): void {
  if (typeof old === 'string' && typeof now === 'string') {
    if (CYRILLIC.test(old)) texts.set(old, now);
  } else if (Array.isArray(old) && Array.isArray(now)) {
    old.forEach((item, i) => {
      const id = idOf(item);
      collect(item, id ? now.find((x) => idOf(x) === id) : now[i], texts);
    });
  } else if (isRecord(old) && isRecord(now)) {
    for (const key of Object.keys(old)) collect(old[key], now[key], texts);
  }
}

function replace<T>(value: T, texts: Map<string, string>): T;
function replace(value: unknown, texts: Map<string, string>): unknown {
  if (typeof value === 'string') return texts.get(value) ?? value;
  if (Array.isArray(value))
    return value.map((item: unknown) => replace(item, texts));
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, replace(item, texts)]),
  );
}

// One renamed skill does not make the data old, so most notes have to be.
function isOld(planner: Planner, example: Planner): boolean {
  const ids = new Set(skillsOf(example).map((skill) => skill.id));
  const builtIn = skillsOf(planner).filter((skill) => ids.has(skill.id));
  const old = builtIn.filter((skill) => CYRILLIC.test(skill.note));
  return old.length > builtIn.length / 2;
}

export function withCurrentTexts(planner: Planner, old = false): Planner {
  // Ids of example workouts depend on the day the example was made for.
  const since = planner.habits[0]?.since ?? '2026-12-24';
  const example = examplePlanner(addDays(since, DAYS));
  if (!old && !isOld(planner, example)) return planner;
  const texts = new Map<string, string>();
  collect(planner, example, texts);
  for (const { columns } of planner.projects)
    collect(columns, DEFAULT_COLUMNS, texts);
  return replace(planner, texts);
}
