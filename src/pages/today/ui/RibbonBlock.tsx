import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import {
  DIRECTIONS,
  nudge,
  spanOf,
  spanOn,
  type Span,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask, moveTask } from '@/features/edit-task/index.ts';
import { DAY } from '@/shared/lib/index.ts';
import { color } from '@/shared/ui/index.ts';
import { isWide, type Ribbon } from '../model/ribbon.ts';
import type { RibbonMode } from '../model/useRibbonDrag.ts';

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

interface Props {
  task: Task;
  day: string;
  span: Span; // where it is shown: under the pointer while it is dragged
  lane: number;
  ribbon: Ribbon;
  step: number;
  moving: boolean;
  away: boolean; // over the tray
  onGrab: (event: PointerEvent, task: Task, mode: RibbonMode) => void;
}

// A task on the ribbon, with an edge on each side to change its length
export default function RibbonBlock(props: Props) {
  const { task, day, span, lane, ribbon, step, moving, away, onGrab } = props;
  const { share } = ribbon;
  const wide = isWide(span);
  const text = (
    <span className="ribbon-text">
      <b>{task.title}</b>
      <small>{spanOn(day, span)}</small>
    </span>
  );

  // Arrows move a task, Shift with arrows changes its length.
  const onKeyDown = (event: KeyboardEvent) => {
    const side = ARROWS[event.key];
    const saved = spanOf(task);
    if (!side || !saved) return;
    event.preventDefault();
    moveTask(task, {
      date: day,
      ...nudge(
        saved,
        side * step,
        event.shiftKey,
        step,
        Math.max(DAY, ribbon.to),
      ),
    });
  };

  return (
    <button
      type="button"
      className="ribbon-task tinted"
      aria-label={`${task.title}, ${spanOn(day, span)}`}
      aria-describedby="ribbon-help"
      data-drag=""
      data-done={task.done || undefined}
      data-moving={moving || undefined}
      data-away={away || undefined}
      style={
        {
          ...color(DIRECTIONS[task.dir].color),
          left: `${share(span.start)}%`,
          '--lane': lane,
          '--length': share(span.end) - share(span.start),
        } as CSSProperties
      }
      onPointerDown={(event) => onGrab(event, task, 'move')}
      onKeyDown={onKeyDown}
      onClick={() => editTask(task)}
    >
      <span className="ribbon-block">
        <i
          data-edge="start"
          onPointerDown={(event) => onGrab(event, task, 'start')}
        />
        {wide && text}
        <i
          data-edge="end"
          onPointerDown={(event) => onGrab(event, task, 'end')}
        />
      </span>
      {!wide && text}
    </button>
  );
}
