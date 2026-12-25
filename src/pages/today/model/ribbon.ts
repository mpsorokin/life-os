import {
  hourScale,
  laneOut,
  spanOf,
  type HourScale,
  type Span,
  type Task,
} from '@/entities/planner/index.ts';

// A block this long fits its own label, a shorter one has it on the right.
const WIDE = 105;
const LABEL = 135;

export interface RibbonTask extends Span {
  task: Task;
  wide: boolean;
  lane: number;
}

export interface Ribbon extends HourScale {
  lanes: number;
  items: RibbonTask[];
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
  const others = ribbon.items.filter((item) => item.task.id !== id);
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

// The ribbon shows the hours from the settings, wider if there are earlier or
// later tasks.
export function layoutRibbon(tasks: Task[], shown?: Span): Ribbon {
  const timed = tasks.flatMap((task) => {
    const span = spanOf(task);
    return span ? [{ task, ...span }] : [];
  });
  const items = laneOut(
    timed.map((t) => ({
      task: t.task,
      ...withLabel(t),
      until: t.end,
      wide: isWide(t),
    })),
  ).map(({ task, start, until, wide, lane }) => ({
    task,
    start,
    end: until,
    wide,
    lane,
  }));
  return {
    ...hourScale(timed, shown),
    lanes: Math.max(2, ...items.map((item) => item.lane + 1)),
    items,
  };
}
