// Levels are written by hand: "HSK 1–2", "B1-B2", "Advanced". A range stands for each of
// its levels, so a text for HSK 1–2 is found by HSK 1 and by HSK 2.
const HSK = Array.from({ length: 9 }, (_, i) => `HSK ${i + 1}`);
const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const SCALES = [HSK, CEFR];

const tidy = (text: string) =>
  text
    .trim()
    .replace(/\s*[-‐‑‒–—―−]\s*/g, '-')
    .replace(/\s+/g, ' ');

export function levelsOf(text: string): string[] {
  const level = tidy(text);
  const [, from, to] =
    /^HSK ?(\d)(?:-(?:HSK ?)?(\d))?$/i.exec(level) ??
    /^([ABC][12])(?:-([ABC][12]))?$/i.exec(level) ??
    [];
  if (!from) return [level];
  const named = (part: string) =>
    /^\d$/.test(part) ? `HSK ${part}` : part.toUpperCase();
  for (const scale of SCALES) {
    const start = scale.indexOf(named(from));
    const end = scale.indexOf(named(to ?? from));
    if (start >= 0 && end >= start) return scale.slice(start, end + 1);
  }
  return [level];
}

// The other way: neighbours of one scale are one range again.
export function levelRanges(
  levels: readonly string[],
): { label: string; levels: string[] }[] {
  const known = SCALES.flatMap((scale) => {
    const runs: string[][] = [];
    scale.forEach((level, i) => {
      if (!levels.includes(level)) return;
      const last = runs.at(-1);
      if (last && last.at(-1) === scale[i - 1]) last.push(level);
      else runs.push([level]);
    });
    return runs;
  });
  const others = levels
    .filter((level) => !SCALES.flat().includes(level))
    .map((level) => [level]);
  return [...known, ...others].map((run) => {
    const [first = '', last = first] = [run[0], run.at(-1)];
    const label =
      first === last ? first : `${first}–${last.replace('HSK ', '')}`;
    return { label, levels: run };
  });
}
