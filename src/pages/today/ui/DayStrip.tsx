import { useState } from 'react';
import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  dayLoad,
  lengthLabel,
  type Planner,
} from '@/entities/planner/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { DayLoad } from '@/widgets/day-load/index.ts';
import { summaryOf } from '../model/summary.ts';
import SummaryLinks from './SummaryLinks.tsx';
import './dayStrip.css';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

// The day summary in one line that opens the rest. A day that holds too much says so
// while it is closed.
export default function DayStrip({ planner, day, today }: Props) {
  const [isOpen, setOpen] = useState(false);
  const calendar = useStoredValue(calendarStore);
  const { share: taken, over } = dayLoad(
    planner,
    day,
    availableOn(calendar, day).all,
  );
  const { total, isAhead, share, tasks, habits, focus, about } = summaryOf(
    planner,
    day,
    today,
  );
  const many = (n: number, name: string) => (n === 1 ? name : `${name}s`);
  const numbers: [value: string, name: string][] = isAhead
    ? [
        [`${tasks.total}`, many(tasks.total, 'task')],
        [`${habits.total}`, many(habits.total, 'habit')],
        [`${total}`, 'planned'],
      ]
    : [
        [`${tasks.done}/${tasks.total}`, 'tasks'],
        [`${habits.done}/${habits.total}`, 'habits'],
        [`${focus} min`, 'focus'],
      ];
  return (
    <section className="card day-strip" aria-label="Day summary">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        {total === 0 ? (
          <span className="day-strip-none">
            <b>No plan</b>
            {focus > 0 && `${focus} min focus`}
          </span>
        ) : (
          <>
            {!isAhead && (
              <span className="day-strip-ring" style={shareStyle(share)}>
                <b>{Math.round(share * 100)}%</b>
                <span className="sr-only">done</span>
              </span>
            )}
            {numbers.map(([value, name]) => (
              <span key={name}>
                <b>{value}</b> {name}
              </span>
            ))}
          </>
        )}
        {taken !== null && over > 0 && <em>{lengthLabel(over)} over</em>}
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
      </button>
      {isOpen && (
        <div className="summary">
          <DayLoad planner={planner} day={day}>
            <p>{about}</p>
            <SummaryLinks day={day} today={today} />
          </DayLoad>
        </div>
      )}
    </section>
  );
}
