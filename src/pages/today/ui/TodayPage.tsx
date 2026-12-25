import {
  changePlanner,
  deadlinesOn,
  lateWeekTasks,
  missedDeadlines,
  tasksOfWeek,
  tasksOn,
  toggleTask,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import { FocusCard } from '@/features/focus-timer/index.ts';
import { InstallCard } from '@/features/install-app/index.ts';
import { TimerButton } from '@/features/track-time/index.ts';
import { appVersion } from '@/shared/config/index.ts';
import { mondayOf, useDayParam } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import DayHero from './DayHero.tsx';
import DayRibbon from './DayRibbon.tsx';
import DaySummary from './DaySummary.tsx';
import HabitList from './HabitList.tsx';
import Interview from './Interview.tsx';
import Unlocks from './Unlocks.tsx';
import './today.css';

export default function TodayPage() {
  const { now, today, day, openDay } = useDayParam();
  const planner = usePlanner(today);
  const tasks = tasksOn(planner, day);
  const isToday = day === today;
  const deadlines = [
    ...(isToday ? missedDeadlines(planner, day) : []),
    ...deadlinesOn(planner, day),
  ];
  // A task with a deadline today is not listed twice.
  const ofWeek = [
    ...(isToday ? lateWeekTasks(planner, today) : []),
    ...tasksOfWeek(planner, day),
  ].filter((task) => !deadlines.some((other) => other.id === task.id));

  const list = (items: Task[]) => (
    <ul className="today-tasks">
      {items.map((task) => (
        <TaskItem
          key={task.id}
          planner={planner}
          task={task}
          now={now}
          action={<TimerButton planner={planner} task={task} />}
        />
      ))}
    </ul>
  );

  return (
    <>
      <div className="today-top">
        <DayHero
          planner={planner}
          day={day}
          today={today}
          hour={now.getHours()}
          onOpen={openDay}
          onToggleTask={(id) => changePlanner((p) => toggleTask(p, id))}
        />
        <DaySummary planner={planner} day={day} today={today} />
      </div>
      <DayRibbon tasks={tasks} day={day} now={now} isToday={isToday} />
      <div className="today-cards">
        <section className="card">
          <div className="card-top">
            <h2>Tasks</h2>
            <span>
              {tasks.filter((t) => t.done).length} of {tasks.length}
            </span>
          </div>
          {list(tasks)}
          <button type="button" className="add" onClick={() => newTask(day)}>
            <Icon name="plus" />
            Add a task
          </button>
          {deadlines.length > 0 && (
            <section className="today-group" aria-label="Deadlines">
              <h3>
                <Icon name="flag" />
                Deadlines
              </h3>
              {list(deadlines)}
            </section>
          )}
          <section className="today-group" aria-label="For the week">
            <h3>
              <Icon name="calendar-days" />
              For the week
            </h3>
            {list(ofWeek)}
            <button
              type="button"
              className="add"
              onClick={() => newTask(null, { week: mondayOf(day) })}
            >
              <Icon name="plus" />
              Add for the week
            </button>
          </section>
        </section>
        <HabitList planner={planner} day={day} today={today} />
        <div className="today-side">
          <FocusCard planner={planner} today={today} />
          <Unlocks
            planner={planner}
            tasks={tasks}
            title={isToday ? 'Next steps after today' : 'Next steps'}
          />
          <Interview
            interview={planner.interview}
            planner={planner}
            today={today}
          />
        </div>
      </div>
      <InstallCard />
      <p className="today-version">Version {appVersion}</p>
    </>
  );
}
