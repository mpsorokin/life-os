import { Navigate, useParams } from 'react-router';
import {
  deadlinesOn,
  tasksOfWeek,
  tasksOn,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import {
  addDays,
  counted,
  monthStart,
  monthTitle,
  monthWeeks,
  useDayParam,
  useStoredValue,
  weekLabel,
  weekNumber,
  weekOf,
} from '@/shared/lib/index.ts';
import { PrintButton, WeekSwitch } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';
import DaysView from './DaysView.tsx';
import HoursView from './HoursView.tsx';
import MonthView from './MonthView.tsx';
import './week.css';

export default function WeekPage() {
  const { view } = useParams();
  const { now, today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const days = weekOf(day);
  const month = view === 'month';
  if (view && view !== 'hours' && !month)
    return <Navigate to="/planner" replace />;

  const shown = month
    ? monthWeeks(day)
        .flat()
        .filter((d) => d.slice(0, 7) === day.slice(0, 7))
        .flatMap((d) => tasksOn(planner, d))
    : [
        ...days.flatMap((d) => tasksOn(planner, d)),
        ...tasksOfWeek(planner, day),
      ];
  const done = shown.filter((task) => task.done).length;
  const visible = (tasks: Task[]) =>
    calendar.completed ? tasks : tasks.filter((task) => !task.done);
  const hasPlans = (d: string) =>
    visible(tasksOn(planner, d)).length > 0 ||
    deadlinesOn(planner, d).length > 0;
  const props = { planner, day, today, now, calendar, visible, hasPlans };
  const title = month ? monthTitle(day) : weekLabel(day);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {calendar.weekNumbers && !month && `Week ${weekNumber(day)}: `}
            {counted(shown.length, 'task')}, {done} done
          </p>
        </div>
        <div className="head-actions">
          <PlannerTabs planner={planner} />
          {month ? (
            <WeekSwitch
              label="This month"
              names={['Previous month', 'Next month']}
              onPrevious={() => openDay(monthStart(day, -1))}
              onReset={() => openDay(today)}
              onNext={() => openDay(monthStart(day, 1))}
            />
          ) : (
            <WeekSwitch
              label="This week"
              onPrevious={() => openDay(addDays(day, -7))}
              onReset={() => openDay(today)}
              onNext={() => openDay(addDays(day, 7))}
            />
          )}
          <PrintButton name={`Plan, ${title}`} />
        </div>
      </div>
      {month ? (
        <MonthView {...props} />
      ) : view === 'hours' ? (
        <HoursView {...props} />
      ) : (
        <DaysView {...props} />
      )}
    </>
  );
}
