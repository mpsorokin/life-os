// Pieces of time as numbers: minutes of a day or milliseconds. An end is not a
// part of its piece, so two that only touch do not overlap.
export interface Span {
  start: number;
  end: number;
}

// Puts pieces that overlap or touch together, earliest first
export function mergeSpans(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const { start, end } of [...spans].sort((a, b) => a.start - b.start)) {
    if (end <= start) continue;
    const last = merged.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  return merged;
}

// What is left of the first pieces without the others
export function withoutSpans(spans: Span[], taken: Span[]): Span[] {
  const cuts = mergeSpans(taken);
  return mergeSpans(spans).flatMap(({ start, end }) => {
    const left: Span[] = [];
    let from = start;
    for (const cut of cuts) {
      if (cut.end <= from || cut.start >= end) continue;
      if (cut.start > from) left.push({ start: from, end: cut.start });
      from = cut.end;
    }
    if (from < end) left.push({ start: from, end });
    return left;
  });
}

// What both have
export const commonSpans = (spans: Span[], others: Span[]) =>
  withoutSpans(spans, withoutSpans(spans, others));

export const lengthOf = (spans: Span[]) =>
  spans.reduce((sum, { start, end }) => sum + end - start, 0);
