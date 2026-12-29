import { Navigate, useParams } from 'react-router';
import {
  deadlinesOn,
  eventsOn,
  milestonesOn,
  tasksOfWeek,
  tasksOn,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { calendarStore } from '@/entities/account/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import {
  counted,
  dayAndMonthShort,
  monthTitle,
  monthWeeks,
  PHONE,
  useDayParam,
  useMedia,
  useNow,
  useStoredValue,
  rangeLabel,
  weekLabel,
  weekNumber,
  weekOf,
} from '@/shared/lib/index.ts';
import { PageHead, PeriodSwitch, PrintButton } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';
import DaysView from './DaysView.tsx';
import HoursView from './HoursView.tsx';
import MonthView from './MonthView.tsx';
import PhoneHead from './PhoneHead.tsx';
import './week.css';
import './weekPhone.css';

export default function WeekPage() {
  const { view } = useParams();
  const isPhone = useMedia(PHONE);
  const now = useNow();
  const { today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const calendar = useStoredValue(calendarStore);
  const days = weekOf(day);
  const month = view === 'month';
  if (view && view !== 'hours' && !month)
    return <Navigate to={PATHS.planner} replace />;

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
    eventsOn(planner, d).length > 0 ||
    deadlinesOn(planner, d).length > 0 ||
    milestonesOn(planner, d).length > 0;
  const props = { planner, day, today, now, calendar, visible, hasPlans };
  const title = month ? monthTitle(day) : weekLabel(day);
  const [from = day] = days;
  const printed = month ? title : rangeLabel({ from, to: days.at(-1) ?? day });

  const about = (
    <>
      {calendar.weekNumbers && !month && `Week ${weekNumber(day)}: `}
      {counted(shown.length, 'task')}, {done} done
    </>
  );

  return (
    <>
      {isPhone ? (
        <PhoneHead
          planner={planner}
          title={month ? title : weekLabel(day, dayAndMonthShort)}
          about={about}
          printed={`Plan, ${printed}`}
          isMonth={month}
          day={day}
          today={today}
          onOpen={openDay}
        />
      ) : (
        <PageHead title={title} about={about}>
          <PlannerTabs planner={planner} />
          <PeriodSwitch
            label={month ? 'This month' : 'This week'}
            monthly={month}
            day={day}
            today={today}
            onOpen={openDay}
          />
          <PrintButton name={`Plan, ${printed}`} />
        </PageHead>
      )}
      {month ? (
        <MonthView {...props} />
      ) : view === 'hours' ? (
        <HoursView {...props} />
      ) : (
        <DaysView {...props} onOpen={openDay} />
      )}
    </>
  );
}
