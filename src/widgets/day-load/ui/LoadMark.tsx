import {
  availableOn,
  type CalendarSettings,
} from '@/entities/account/index.ts';
import {
  dayLoad,
  lengthLabel,
  type Planner,
} from '@/entities/planner/index.ts';
import './dayLoad.css';

interface Props {
  planner: Planner; // while a task is dragged, as if it were dropped
  day: string;
  calendar: CalendarSettings;
}

// How full a day is, for the head of its column
export function LoadMark({ planner, day, calendar }: Props) {
  if (!calendar.load) return null;
  const load = dayLoad(planner, day, availableOn(calendar, day).all);
  const planned = load.taken + load.toPlace;
  if (planned === 0 && load.outside === 0) return null;
  return (
    <p className="load-mark" data-over={load.over > 0 || undefined}>
      {load.share === null
        ? 'No time available'
        : `${lengthLabel(planned)} of ${lengthLabel(load.allowed)}`}
      {load.over > 0 && load.share !== null && (
        <b>{lengthLabel(load.over)} over</b>
      )}
      {load.outside > 0 && <span>{lengthLabel(load.outside)} off hours</span>}
    </p>
  );
}
