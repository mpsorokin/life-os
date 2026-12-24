import { useSearchParams } from 'react-router';
import {
  changePlanner,
  examplePlanner,
  isEmpty,
  setMark,
  tasksOn,
  toggleTask,
  usePlanner,
} from '@/entities/planner/index.ts';
import { appVersion } from '@/shared/config/index.ts';
import { isDay, toDay, useNow } from '@/shared/lib/index.ts';
import DayHero from './DayHero.tsx';
import DayLine from './DayLine.tsx';
import DaySummary from './DaySummary.tsx';
import HabitList from './HabitList.tsx';
import Interview from './Interview.tsx';
import TaskList from './TaskList.tsx';
import Unlocks from './Unlocks.tsx';
import './today.css';

// Выбранный день живёт в адресе (?day=2027-01-05), сегодняшний — без параметра,
// чтобы после полуночи страница сама перешла на новый день.
export default function TodayPage() {
  const now = useNow();
  const [params, setParams] = useSearchParams();
  const today = toDay(now);
  const planner = usePlanner(today);
  const asked = params.get('day');
  const day = isDay(asked) ? asked : today;
  const tasks = tasksOn(planner, day);
  const empty = isEmpty(planner);

  const openDay = (next: string) => {
    void setParams(next === today ? {} : { day: next }, {
      replace: true,
      preventScrollReset: true,
      // Экран меняется вместе с адресом: иначе второе быстрое смахивание
      // отсчитает неделю от прежнего дня.
      flushSync: true,
    });
  };
  const toggle = (id: string) => changePlanner(today, (p) => toggleTask(p, id));

  return (
    <>
      <div className="today-top" data-empty={empty || undefined}>
        <DayHero
          planner={planner}
          day={day}
          today={today}
          hour={now.getHours()}
          onOpen={openDay}
          onToggleTask={toggle}
        />
        {!empty && <DaySummary planner={planner} day={day} today={today} />}
      </div>
      {empty ? (
        <section className="card today-start">
          <h2>С чего начать</h2>
          <p className="muted">
            Добавлять свои дела и привычки можно будет на следующих этапах. Пока
            посмотрите, как планер выглядит заполненным.
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => changePlanner(today, () => examplePlanner(today))}
          >
            Показать пример
          </button>
        </section>
      ) : (
        <>
          <DayLine tasks={tasks} now={now} isToday={day === today} />
          <div className="today-cards">
            <TaskList tasks={tasks} onToggle={toggle} />
            <HabitList
              planner={planner}
              day={day}
              onMark={(habit, value) =>
                changePlanner(today, (p) => setMark(p, habit, day, value))
              }
            />
            <div className="today-side">
              <Unlocks planner={planner} day={day} isToday={day === today} />
              <Interview
                planner={planner}
                today={today}
                onChange={(interview) =>
                  changePlanner(today, (p) => ({ ...p, interview }))
                }
              />
            </div>
          </div>
        </>
      )}
      <p className="today-version">Версия {appVersion}</p>
    </>
  );
}
