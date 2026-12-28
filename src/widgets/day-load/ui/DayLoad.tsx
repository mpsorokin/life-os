import { availableOn, calendarStore } from '@/entities/account/index.ts';
import {
  dayLoad,
  lengthLabel,
  tasksOfWeek,
  type Planner,
} from '@/entities/planner/index.ts';
import type { ReactNode } from 'react';
import { counted, useStoredValue } from '@/shared/lib/index.ts';
import { Fold, shareStyle } from '@/shared/ui/index.ts';
import './dayLoad.css';

const percent = (share: number) => `${Number((share * 100).toFixed(1))}%`;

interface Props {
  planner: Planner;
  day: string;
  isFolded?: boolean; // all but the main line stands behind Details
  children?: ReactNode; // what else belongs there
}

// How much of the time for plans a day takes, what is left and what still waits
// for an hour. Tasks of the week stay apart until they get a day.
export function DayLoad({ planner, day, isFolded, children }: Props) {
  const calendar = useStoredValue(calendarStore);
  const { all, work, personal } = availableOn(calendar, day);
  const load = dayLoad(planner, day, all);
  const { share, over, toPlace, unknown, outside } = load;
  const ofWeek = tasksOfWeek(planner, day).filter((task) => !task.done);
  const weekMinutes = ofWeek.reduce((sum, t) => sum + (t.minutes ?? 0), 0);
  const parts = [
    toPlace > 0 && `${lengthLabel(toPlace)} without an hour yet`,
    unknown > 0 && `${counted(unknown, 'task')} without an estimate`,
    outside > 0 && `${lengthLabel(outside)} outside the time for plans`,
    ofWeek.length > 0 &&
      `For the week, without a day: ${counted(ofWeek.length, 'task')}${weekMinutes > 0 ? `, ${lengthLabel(weekMinutes)}` : ''}`,
  ].filter(Boolean);
  const more = (
    <>
      {share !== null && over > 0 && (
        <p>
          {lengthLabel(load.taken)} of {lengthLabel(load.allowed)} taken
        </p>
      )}
      {share !== null && work && personal.length > 0 && (
        <p>
          Work: {lengthLabel(dayLoad(planner, day, work).left)} left. Personal:{' '}
          {lengthLabel(dayLoad(planner, day, personal).left)} left.
        </p>
      )}
      {parts.length > 0 && <p>{parts.join('. ')}.</p>}
      {children}
    </>
  );

  return (
    <section className="day-load" aria-label="Load of the day">
      {share === null ? (
        <p>
          <b>{all.length === 0 ? 'Day off' : 'No time available'}</b>
          {load.taken + toPlace > 0 &&
            ` ${lengthLabel(load.taken + toPlace)} planned`}
        </p>
      ) : (
        <>
          <p>
            <span>Busy</span>{' '}
            <b data-over={over > 0 || undefined}>{percent(share)}</b>
            {over > 0
              ? `${lengthLabel(over)} more than the day holds`
              : `${lengthLabel(load.taken)} of ${lengthLabel(load.allowed)}, ${lengthLabel(load.left)} left`}
          </p>
          <i style={shareStyle(Math.min(share, 1))} />
        </>
      )}
      {isFolded ? <Fold title="Details">{() => more}</Fold> : more}
    </section>
  );
}
