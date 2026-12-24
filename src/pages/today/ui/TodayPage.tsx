import {
  changePlanner,
  tasksOn,
  toggleTask,
  usePlanner,
} from '@/entities/planner/index.ts';
import { newTask, TaskItem } from '@/features/edit-task/index.ts';
import { FocusCard } from '@/features/focus-timer/index.ts';
import { InstallCard } from '@/features/install-app/index.ts';
import { appVersion } from '@/shared/config/index.ts';
import { useDayParam } from '@/shared/lib/index.ts';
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
      <DayRibbon tasks={tasks} day={day} now={now} isToday={day === today} />
      <div className="today-cards">
        <section className="card">
          <div className="card-top">
            <h2>Дела</h2>
            <span>
              {tasks.filter((t) => t.done).length} из {tasks.length}
            </span>
          </div>
          <ul className="today-tasks">
            {tasks.map((task) => (
              <TaskItem key={task.id} planner={planner} task={task} />
            ))}
          </ul>
          <button type="button" className="add" onClick={() => newTask(day)}>
            <Icon name="plus" />
            Добавить дело
          </button>
        </section>
        <HabitList planner={planner} day={day} today={today} />
        <div className="today-side">
          <FocusCard planner={planner} today={today} />
          <Unlocks
            planner={planner}
            tasks={tasks}
            title={
              day === today ? 'Сегодня может открыться' : 'Может открыться'
            }
          />
          <Interview
            interview={planner.interview}
            planner={planner}
            today={today}
          />
        </div>
      </div>
      <InstallCard />
      <p className="today-version">Версия {appVersion}</p>
    </>
  );
}
