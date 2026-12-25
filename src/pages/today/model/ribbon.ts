import {
  hourScale,
  laneOut,
  taskEntries,
  type Entry,
  type HourScale,
  type Span,
  type Task,
} from '@/entities/planner/index.ts';

// A block this long fits its own label, a shorter one has it on the right.
const WIDE = 105;
const LABEL = 135;

interface Placed {
  wide: boolean;
  lane: number;
}
export type RibbonTask = Span & Placed & { id: string; task: Task };
export type RibbonEntry = Entry & Placed;

export interface Ribbon extends HourScale {
  lanes: number;
  items: RibbonTask[];
  fixed: RibbonEntry[]; // events and what else is not dragged
}

export const isWide = (span: Span) => span.end - span.start >= WIDE;

// A task with its label, in minutes of the ribbon
const withLabel = (span: Span): Span => ({
  start: span.start,
  end: isWide(span) ? span.end : span.end + LABEL,
});

// The lane for a dragged task: its own if there is room, else the first free
// one. If labels take every lane, only the blocks count.
export function laneFor(span: Span, own: number, ribbon: Ribbon, id: string) {
  const others: (Span & Placed)[] = [
    ...ribbon.items.filter((item) => item.task.id !== id),
    ...ribbon.fixed,
  ];
  const lanes = [own, ...Array.from({ length: ribbon.lanes }, (_, i) => i)];
  const free = (size: (span: Span) => Span) => {
    const mine = size(span);
    return lanes.find((lane) =>
      others.every((item) => {
        const other = size(item);
        return (
          item.lane !== lane ||
          other.end <= mine.start ||
          other.start >= mine.end
        );
      }),
    );
  };
  return free(withLabel) ?? free((block) => block) ?? ribbon.lanes - 1;
}

// The ribbon shows the hours from the settings, wider if there is something earlier
// or later.
export function layoutRibbon(
  tasks: Task[],
  shown?: Span,
  beside: Entry[] = [],
): Ribbon {
  const entries: Entry[] = [...taskEntries(tasks), ...beside];
  const placed: RibbonEntry[] = laneOut(
    entries.map((entry) => ({ entry, ...withLabel(entry) })),
  ).map(({ entry, lane }) => ({ ...entry, lane, wide: isWide(entry) }));
  return {
    ...hourScale(entries, shown),
    lanes: Math.max(2, ...placed.map((entry) => entry.lane + 1)),
    items: placed.flatMap((entry) =>
      entry.task && !beside.some(({ id }) => id === entry.id) ? [entry] : [],
    ),
    fixed: placed.filter(({ id }) => beside.some((other) => other.id === id)),
  };
}
