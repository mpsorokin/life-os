import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import {
  blockStyle,
  DIRECTIONS,
  HourGrid,
  hourScale,
  laneOut,
  nudge,
  snapLength,
  snapStart,
  spanOn,
  spotAt,
  startOn,
  taskStart,
  withPart,
  type DayDraft,
  type DayPlan,
  type ItemEdit,
  type Part,
} from '@/entities/planner/index.ts';
import { useDrag, type DragPoint } from '@/shared/lib/index.ts';
import { linesOf, type Line } from '../model.ts';

type Held = { line: Line };

interface Props {
  plan: DayPlan;
  today: string;
  now: Date;
  step: number;
  draftWith: (item: string | null, edit: ItemEdit | null) => DayDraft;
  onEdit: (item: string, edit: ItemEdit) => void;
}

const MIN_HEIGHT = 20; // minutes, so that a reminder can be read

// The draft on the hours of the day. What is made by the template can be dragged,
// what is in the plan already stands still. While something is dragged, the rest of
// the draft goes around it as if it were dropped.
export default function DraftLine(props: Props) {
  const { plan, today, now, step, draftWith, onEdit } = props;
  const { day, start, until } = plan;
  const field = useRef<HTMLDivElement>(null);
  const editOf = ({ row, part }: Line, place: Part) =>
    row && withPart(row, plan.edits[row.item.id], part, place);
  const { dragged, grab } = useDrag<Held, Part>(({ line }, place) => {
    const edit = editOf(line, place);
    if (line.row && edit) onEdit(line.row.item.id, edit);
  });
  const draft = dragged?.line.row
    ? draftWith(dragged.line.row.item.id, editOf(dragged.line, dragged.place))
    : draftWith(null, null);
  const lines = linesOf(draft);
  const scale = hourScale(
    lines.map((line) => ({ start: line.start, end: line.end })),
    { start, end: until },
  );
  const days = [day];
  const minuteUnder = ({ x, y }: DragPoint) =>
    spotAt(field.current, days, scale, { x, y })?.minute ?? 0;

  const lift = (event: PointerEvent, line: Line, resize = false) => {
    if (!line.row) return;
    event.stopPropagation();
    const minutes = line.end - line.start;
    const offset =
      minuteUnder({ x: event.clientX, y: event.clientY }) -
      (resize ? line.end : line.start);
    grab(event, { line }, (point): Part => {
      const minute = minuteUnder(point) - offset;
      return resize
        ? {
            start: line.start,
            minutes: snapLength(
              minute - line.start,
              line.start,
              step,
              scale.to,
            ),
          }
        : {
            start: snapStart(minute, minutes, scale.from, scale.to, step),
            minutes,
          };
    });
  };

  // The same with arrows, Shift changes the length.
  const onKeyDown = (event: KeyboardEvent, line: Line) => {
    const by = { ArrowUp: -step, ArrowDown: step }[event.key];
    if (!by || !line.row) return;
    event.preventDefault();
    const { minutes, ...time } = nudge(
      line,
      by,
      event.shiftKey,
      step,
      scale.to,
    );
    const edit = editOf(line, { start: taskStart(time), minutes });
    if (edit) onEdit(line.row.item.id, edit);
  };

  const blocks = laneOut(
    lines.map((line) => ({
      ...line,
      last: line.end,
      end: Math.max(line.end, line.start + MIN_HEIGHT),
    })),
  ).sort((a, b) => a.key.localeCompare(b.key));

  return (
    <HourGrid
      label="Draft by the hour"
      field={field}
      days={days}
      day={day}
      now={now}
      today={today}
      scale={scale}
      openAt={start}
      head={(date) => <div key={date} className="hours-head" />}
      onAdd={() => {}}
    >
      {blocks.map((block) => {
        const { key, row, standing, title, last, ...line } = block;
        const source = row?.item ?? standing?.source;
        const kind = row?.item.kind ?? standing?.kind;
        const span = { start: line.start, end: last };
        const when =
          span.start === span.end
            ? startOn(day, span.start)
            : spanOn(day, span);
        const own = { ...line, end: last, key, row, standing, title };
        const look = {
          className: 'hours-task tinted',
          'data-kind': kind === 'task' ? undefined : kind,
          'data-short': block.end - block.start < 45 || undefined,
          style: blockStyle(DIRECTIONS[source?.dir ?? 'life'].color, scale, {
            ...block,
            column: 0,
          }),
        };
        if (!row)
          return (
            <div key={key} {...look} data-standing="">
              <b>{title}</b>
              <small>{when}</small>
            </div>
          );
        return (
          <button
            type="button"
            key={key}
            {...look}
            aria-label={`Move ${title}, ${when}`}
            data-drag=""
            data-moving={dragged?.line.key === key || undefined}
            onPointerDown={(event) => lift(event, own)}
            onKeyDown={(event) => onKeyDown(event, own)}
          >
            <b>{title}</b>
            <small>{when}</small>
            {kind !== 'reminder' && (
              <i
                data-edge=""
                onPointerDown={(event) => lift(event, own, true)}
              />
            )}
          </button>
        );
      })}
    </HourGrid>
  );
}
