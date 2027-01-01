import { useState } from 'react';
import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  freeSlots,
  slotSpan,
  spanOn,
  type Entry,
  type Slot,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import TaskList from './cards/TaskList.tsx';
import FreeDialog from './cards/FreeDialog.tsx';

interface Props {
  planner: Planner;
  day: string;
  entries: Entry[];
  tasks: Task[];
  now: Date;
  nextId?: string;
}

export default function VerticalSchedule({
  planner,
  day,
  entries,
  tasks,
  now,
  nextId,
}: Props) {
  const calendar = useStoredValue(calendarStore);
  const [chosen, setChosen] = useState<Slot | null>(null);
  const slots = freeSlots(
    planner,
    day,
    availableOn(calendar, day).all,
    now.getTime(),
    calendar,
  );
  const rows = [
    ...entries,
    ...slots.map((slot) => ({ ...slotSpan(day, slot), slot })),
  ].sort((a, b) => a.start - b.start);
  const untimed = tasks.filter((task) => !task.time);
  return (
    <div className="vertical-schedule">
      {rows.map((row) =>
        'slot' in row ? (
          <button
            type="button"
            className="next-gap"
            key={row.slot.start}
            onClick={() => setChosen(row.slot)}
          >
            {spanOn(day, row)} · Plan here +
          </button>
        ) : (
          <TaskList
            key={row.id}
            planner={planner}
            tasks={row.task ? [row.task] : []}
            events={row.event ? { day, list: [row.event] } : undefined}
            now={now}
            nextId={nextId}
          />
        ),
      )}
      {untimed.length > 0 && (
        <>
          <h3>No time</h3>
          <TaskList planner={planner} tasks={untimed} now={now} />
        </>
      )}
      {chosen && (
        <FreeDialog
          planner={planner}
          day={day}
          slot={chosen}
          onClose={() => setChosen(null)}
        />
      )}
    </div>
  );
}
