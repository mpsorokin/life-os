import { Navigate, NavLink, useLocation, useParams } from 'react-router';
import { tasksOfWeek, tasksOn, usePlanner } from '@/entities/planner/index.ts';
import {
  addDays,
  counted,
  monthStart,
  monthTitle,
  monthWeeks,
  useDayParam,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import { PrintButton, WeekSwitch } from '@/shared/ui/index.ts';
import DaysView from './DaysView.tsx';
import HoursView from './HoursView.tsx';
import MonthView from './MonthView.tsx';
import './week.css';

const VIEWS = [
  { path: '', label: 'Days' },
  { path: '/hours', label: 'Hours' },
  { path: '/month', label: 'Month' },
];

export default function WeekPage() {
  const { view } = useParams();
  const { search } = useLocation();
  const { now, today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const days = weekOf(day);
  const month = view === 'month';
  if (view && !VIEWS.some(({ path }) => path === `/${view}`))
    return <Navigate to="/week" replace />;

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
  const props = { planner, day, today, now };
  const title = month ? monthTitle(day) : weekLabel(day);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {counted(shown.length, 'task')}, {done} done
          </p>
        </div>
        <div className="head-actions">
          <nav className="segment" aria-label="Plan view">
            {VIEWS.map(({ path, label }) => (
              <NavLink key={path} end to={{ pathname: `/week${path}`, search }}>
                {label}
              </NavLink>
            ))}
          </nav>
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
