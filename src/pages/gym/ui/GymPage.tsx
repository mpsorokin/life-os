import { useState } from 'react';
import {
  changePlanner,
  newWorkout,
  pastWorkouts,
  saveWorkout,
  usePlanner,
} from '@/entities/planner/index.ts';
import { shortDate, toDay, uid, useNow } from '@/shared/lib/index.ts';
import WeekGoal from './WeekGoal.tsx';
import WeightCard from './WeightCard.tsx';
import WorkoutCard from './WorkoutCard.tsx';
import './gym.css';

export default function GymPage() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  // Открытая тренировка: выбранная из списка или сегодняшняя
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const current =
    planner.workouts.find((w) => w.id === openId) ??
    planner.workouts.find((w) => !w.done || w.date === today);
  const past = pastWorkouts(planner).filter((w) => w.id !== current?.id);

  const start = () => {
    const id = uid();
    changePlanner((p) => saveWorkout(p, newWorkout(p, id, today)));
    setOpenId(id);
  };

  return (
    <>
      <div className="page-head">
        <h1>Зал и вес</h1>
      </div>
      <div className="gym-top">
        <WeekGoal planner={planner} today={today} />
        <WeightCard planner={planner} today={today} />
      </div>
      <div className="gym-main">
        {current ? (
          <WorkoutCard
            key={current.id}
            planner={planner}
            workout={current}
            today={today}
            onStart={start}
          />
        ) : (
          <section className="card gym-start">
            <h2>Сегодня тренировки ещё нет</h2>
            <p className="muted">
              Возьмём упражнения из прошлого раза, останется вписать повторения.
              Чтобы записать прошедшую тренировку, поменяйте в ней дату.
            </p>
            <button type="button" className="btn" onClick={start}>
              Начать тренировку
            </button>
          </section>
        )}
        <section className="card">
          <h2>Прошлые</h2>
          {past.length === 0 && (
            <p className="muted">Здесь появятся законченные тренировки.</p>
          )}
          <ul className="gym-log">
            {past.slice(0, showAll ? undefined : 6).map((workout) => (
              <li key={workout.id}>
                <button type="button" onClick={() => setOpenId(workout.id)}>
                  <b>{shortDate(workout.date)}</b>
                  <span>
                    {workout.items
                      .map((i) => `${i.exercise} ${i.sets.join('/')}`)
                      .join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {past.length > 6 && (
            <button
              type="button"
              className="add"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Показать последние' : `Показать все ${past.length}`}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
