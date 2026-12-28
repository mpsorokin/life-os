import { useState } from 'react';
import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  atMinute,
  currentPlanner,
  dueLabel,
  freeSlots,
  isStillFree,
  lengthLabel,
  slotMinutes,
  slotSpan,
  spanOn,
  waitingTasks,
  type Planner,
  type Slot,
  type Waiting,
} from '@/entities/planner/index.ts';
import { moveTask, newTask } from '@/features/edit-task/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';

const FROM: Record<Waiting['from'], string> = {
  day: 'for this day',
  week: 'for the week',
  inbox: 'inbox',
};
const GUESSES = [15, 30, 60, 90];

interface Props {
  planner: Planner;
  day: string;
  slot: Slot;
  onClose: () => void;
}

// What fits into a free window. A task without an estimate gets one together with
// its place.
export default function FreeDialog(props: Props) {
  const { planner, day, onClose } = props;
  const [slot, setSlot] = useState(props.slot);
  // The windows as they are now, once the offered one turned out to be taken
  const [instead, setInstead] = useState<Slot[] | null>(null);
  const long = slotMinutes(slot);
  const span = slotSpan(day, slot);
  const waiting = waitingTasks(planner, day);
  const fitting = waiting.filter(({ task }) => (task.minutes ?? 0) <= long);
  const guesses = GUESSES.filter((minutes) => minutes <= long);

  // The minute may have passed, or another tab has planned something here.
  const place = ({ task }: Waiting, minutes: number) => {
    const calendar = calendarStore.get();
    const slots = freeSlots(
      currentPlanner(),
      day,
      availableOn(calendar, day).all,
      Date.now(),
      calendar,
    );
    if (!isStillFree(slots, slot.start, minutes)) {
      setInstead(slots);
      return;
    }
    moveTask(task, { date: day, ...atMinute(span.start), minutes });
    onClose();
  };

  if (instead)
    return (
      <Dialog title="No longer free" onClose={onClose}>
        <p role="alert">
          {spanOn(day, span)} is not free any more, nothing was changed.{' '}
          {instead.length > 0
            ? 'These windows are:'
            : 'There are no other windows on this day.'}
        </p>
        <ul className="free-slots">
          {instead.map((other) => (
            <li key={other.start}>
              <button
                type="button"
                onClick={() => {
                  setSlot(other);
                  setInstead(null);
                }}
              >
                <b>{spanOn(day, slotSpan(day, other))}</b>
                <span>{lengthLabel(slotMinutes(other))}</span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    );

  return (
    <Dialog title={`Free: ${spanOn(day, span)}`} onClose={onClose}>
      <p className="muted">
        {lengthLabel(long)}.{' '}
        {fitting.length > 0
          ? 'Choose what to do then.'
          : 'No open task without an hour fits here.'}
      </p>
      <ul className="free-tasks">
        {fitting.map((item) => {
          const { task, from } = item;
          const { minutes } = task;
          return (
            <li key={task.id}>
              <b>{task.title}</b>
              <span>
                {[
                  minutes ? lengthLabel(minutes) : 'no estimate',
                  task.due && dueLabel(task.due),
                  FROM[from],
                ]
                  .filter(Boolean)
                  .join(', ')}
              </span>
              <div className="pills">
                {(minutes ? [minutes] : guesses).map((length) => (
                  <button
                    type="button"
                    key={length}
                    aria-label={`Put here for ${lengthLabel(length)}: ${task.title}`}
                    onClick={() => place(item, length)}
                  >
                    {minutes ? 'Put here' : lengthLabel(length)}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      {fitting.length < waiting.length && (
        <p className="muted">
          {counted(waiting.length - fitting.length, 'longer task')} would not
          fit.
        </p>
      )}
      <button
        type="button"
        className="add"
        onClick={() => {
          onClose();
          newTask(day, {
            ...atMinute(span.start),
            minutes: Math.min(long, calendarStore.get().taskMinutes),
          });
        }}
      >
        <Icon name="plus" />
        Something new
      </button>
    </Dialog>
  );
}
