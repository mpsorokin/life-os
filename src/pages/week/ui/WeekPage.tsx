import { Navigate, NavLink, useLocation, useParams } from 'react-router';
import { tasksOfWeek, tasksOn, usePlanner } from '@/entities/planner/index.ts';
import {
  addDays,
  dayAndMonth,
  fromDay,
  monthName,
  monthStart,
  monthWeeks,
  plural,
  useDayParam,
  weekOf,
} from '@/shared/lib/index.ts';
import { PrintButton, WeekSwitch } from '@/shared/ui/index.ts';
import DaysView from './DaysView.tsx';
import HoursView from './HoursView.tsx';
import MonthView from './MonthView.tsx';
import './week.css';

const VIEWS = [
  { path: '', label: 'Дни' },
  { path: '/hours', label: 'Часы' },
  { path: '/month', label: 'Месяц' },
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
  const title = month
    ? `${monthName(day)} ${fromDay(day).getFullYear()}`
    : `${dayAndMonth(days[0] ?? day)} – ${dayAndMonth(days[6] ?? day)}`;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">
            {shown.length} {plural(shown.length, 'дело', 'дела', 'дел')},
            сделано {done}
          </p>
        </div>
        <div className="head-actions">
          <nav className="segment" aria-label="Вид плана">
            {VIEWS.map(({ path, label }) => (
              <NavLink key={path} end to={{ pathname: `/week${path}`, search }}>
                {label}
              </NavLink>
            ))}
          </nav>
          {month ? (
            <WeekSwitch
              label="Этот месяц"
              names={['Прошлый месяц', 'Следующий месяц']}
              onPrevious={() => openDay(monthStart(day, -1))}
              onReset={() => openDay(today)}
              onNext={() => openDay(monthStart(day, 1))}
            />
          ) : (
            <WeekSwitch
              label="Эта неделя"
              onPrevious={() => openDay(addDays(day, -7))}
              onReset={() => openDay(today)}
              onNext={() => openDay(addDays(day, 7))}
            />
          )}
          <PrintButton name={`План, ${title}`} />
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
