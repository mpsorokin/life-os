import { useState } from 'react';
import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  freeSlots,
  lengthLabel,
  slotMinutes,
  slotSpan,
  spanOn,
  waitingTasks,
  type Slot,
} from '@/entities/planner/index.ts';
import { counted, useStoredValue } from '@/shared/lib/index.ts';
import type { CardProps } from './props.ts';
import FreeDialog from './FreeDialog.tsx';

// Windows of the day that hold nothing yet. A tap shows what fits into one.
export default function FreeTime({
  planner,
  day,
  today,
  now,
  firstOnly,
}: CardProps & { firstOnly?: boolean }) {
  const calendar = useStoredValue(calendarStore);
  const [chosen, setChosen] = useState<Slot | null>(null);
  const { all } = availableOn(calendar, day);
  const slots = freeSlots(planner, day, all, now.getTime(), calendar);
  if (firstOnly) {
    const first = slots[0];
    if (!first) return null;
    return (
      <>
        <button
          type="button"
          className="next-gap"
          onClick={() => setChosen(first)}
        >
          {lengthLabel(slotMinutes(first))} free ·{' '}
          {spanOn(day, slotSpan(day, first))} +
        </button>
        {chosen && (
          <FreeDialog
            planner={planner}
            day={day}
            slot={chosen}
            onClose={() => setChosen(null)}
          />
        )}
      </>
    );
  }
  const total = slots.reduce((sum, slot) => sum + slotMinutes(slot), 0);
  const waiting = waitingTasks(planner, day).filter(
    ({ from }) => from === 'day',
  );
  const unknown = waiting.filter((w) => !w.task.minutes).length;
  const estimated = waiting.reduce((sum, w) => sum + (w.task.minutes ?? 0), 0);
  return (
    <section className="card" aria-label="Free time">
      <div className="card-top">
        <h2>Free time</h2>
        {total > 0 && <span>{lengthLabel(total)}</span>}
      </div>
      {slots.length === 0 && (
        <p className="muted">
          {day < today
            ? 'This day has passed.'
            : all.length === 0
              ? 'A day off: no time is set aside for plans.'
              : `No free windows of ${lengthLabel(calendar.shortest)} or longer${day === today ? ' are left' : ''}.`}
        </p>
      )}
      <ul className="free-slots">
        {slots.map((slot) => (
          <li key={slot.start}>
            <button type="button" onClick={() => setChosen(slot)}>
              <b>{spanOn(day, slotSpan(day, slot))}</b>
              <span>{lengthLabel(slotMinutes(slot))}</span>
            </button>
          </li>
        ))}
      </ul>
      {day >= today && waiting.length > 0 && (
        <p className="muted">
          Still to place: {counted(waiting.length, 'task')}
          {estimated > 0 && `, ${lengthLabel(estimated)}`}
          {unknown > 0 && `, ${unknown} without an estimate`}
        </p>
      )}
      {chosen && (
        <FreeDialog
          planner={planner}
          day={day}
          slot={chosen}
          onClose={() => setChosen(null)}
        />
      )}
    </section>
  );
}
