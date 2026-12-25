import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import {
  changePlanner,
  newWorkout,
  pastWorkouts,
  saveWorkout,
  usePlanner,
} from '@/entities/planner/index.ts';
import {
  shortDate,
  toDay,
  uid,
  useNow,
  useReveal,
} from '@/shared/lib/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import WeekGoal from './WeekGoal.tsx';
import WorkoutCard from './WorkoutCard.tsx';
import './gym.css';

export default function GymPage() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const { key } = useLocation();
  const asked = useSearchParams()[0].get('workout');
  // The open workout: picked from the list, found by search (?workout=id) or
  // today's
  const [picked, setPicked] = useState<{ key: string; id: string } | null>(
    null,
  );
  const openId = picked?.key === key ? picked.id : asked;
  const setOpenId = (id: string) => setPicked({ key, id });
  useReveal(asked, key);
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
        <h1>Gym</h1>
        <div className="head-actions">
          <LifestyleTabs />
        </div>
      </div>
      <div className="gym-main">
        <WeekGoal planner={planner} today={today} />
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
            <h2>No workout today yet</h2>
            <p className="muted">
              It starts with the exercises of the last one, you only fill in the
              reps. To record a past workout, change its date.
            </p>
            <button type="button" className="btn" onClick={start}>
              Start a workout
            </button>
          </section>
        )}
        <section className="card">
          <h2>Past workouts</h2>
          {past.length === 0 && (
            <p className="muted">Finished workouts will appear here.</p>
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
              {showAll ? 'Show the latest' : `Show all ${past.length}`}
            </button>
          )}
        </section>
      </div>
    </>
  );
}
