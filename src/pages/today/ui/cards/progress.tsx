// Cards about how things go: the week, goals, the gym, weight, the year
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  draftsOf,
  focusOn,
  goalShare,
  lengthLabel,
  linksTo,
  nextTraining,
  reviewWeek,
  trainingsOn,
  weightWeek,
  workoutsInWeek,
} from '@/entities/planner/index.ts';
import {
  formatWeight,
  profileStore,
  weightChange,
} from '@/entities/account/index.ts';
import { editTask, newTask, whenLabel } from '@/features/edit-task/index.ts';
import { WeightForm } from '@/features/record-weight/index.ts';
import {
  StartTraining,
  trainingWhen,
} from '@/features/start-training/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  mondayOf,
  useStoredValue,
  weekdayShort,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import { color, Icon, shareStyle } from '@/shared/ui/index.ts';
import { activeGoals, weekProgress, yearProgress } from '../../model/cards.ts';
import type { CardProps } from './props.ts';

const weekName = (day: string, today: string) =>
  mondayOf(day) === mondayOf(today) ? 'This week' : weekLabel(day);

function Bar(props: { name: string; share: number; children: ReactNode }) {
  return (
    <div className="card-bar" style={shareStyle(props.share)}>
      <span>{props.name}</span>
      <b>{props.children}</b>
      <i />
    </div>
  );
}

export function WeekProgress({ planner, day, today }: CardProps) {
  const { tasks, habits, weekly } = weekProgress(planner, day, today);
  const share = ({ done, total }: typeof tasks) => (total ? done / total : 0);
  return (
    <section className="card" aria-label="Weekly progress">
      <div className="card-top">
        <h2>Weekly progress</h2>
        <span>{weekName(day, today)}</span>
      </div>
      <Bar name="Tasks" share={share(tasks)}>
        {tasks.total ? `${tasks.done} of ${tasks.total}` : 'none planned'}
      </Bar>
      <Bar name="Habits" share={share(habits)}>
        {habits.total ? `${Math.round(share(habits) * 100)}%` : 'none planned'}
      </Bar>
      {weekly.total > 0 && (
        <Bar name="Any days" share={share(weekly)}>
          {weekly.done} of {weekly.total}
        </Bar>
      )}
      {mondayOf(day) <= reviewWeek(today) ? (
        <Link className="add" to={pathTo.review(day)}>
          <Icon name="clipboard-check" />
          Review the week
        </Link>
      ) : (
        <Link className="add" to={pathTo.week(day, today)}>
          <Icon name="calendar-days" />
          Open the week
        </Link>
      )}
    </section>
  );
}

export function Goals({ planner, day, today, card }: CardProps) {
  const goals = activeGoals(planner, today, card.goals);
  return (
    <section className="card" aria-label="Active goals">
      <h2>Active goals</h2>
      {goals.length === 0 && <p className="muted">No open goals.</p>}
      <ul className="card-goals">
        {goals.map(({ goal, step, planned }) => (
          <li
            key={goal.id}
            className="tinted"
            style={color(goal.color, goalShare(planner, goal))}
          >
            <Link to={pathTo.goal(goal.id)}>
              <b>{goal.title}</b>
              <span>
                {step ? `Next: ${step.text}` : 'No open steps'}
                {step &&
                  step.waits.length > 0 &&
                  `, first ${step.waits.join(', ')}`}
                {planned && ` (${whenLabel({ ...planned, time: null })})`}
              </span>
              <i />
            </Link>
            {step && !planned && step.waits.length === 0 && (
              <button
                type="button"
                className="icon-button"
                title="Plan"
                aria-label={`Plan: ${step.text}`}
                onClick={() =>
                  newTask(day < today ? today : day, {
                    title: step.text,
                    dir: step.dir,
                    ...linksTo(step.link),
                  })
                }
              >
                <Icon name="calendar-days" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GymWeek({ planner, day, today }: CardProps) {
  const trained = new Set(
    planner.workouts.filter((w) => w.done).map((w) => w.date),
  );
  const [draft] = draftsOf(planner);
  // On its own page a day shows its plan. Today comes the workout that goes on, then
  // the one to start.
  const isToday = day === today;
  const next = isToday ? nextTraining(planner, today) : null;
  const canStart = next !== null && (next.day === today || next.day === null);
  const [planned] = isToday ? [] : trainingsOn(planner, day);
  const shown = planned ?? (draft ? undefined : next?.task);
  return (
    <section className="card" aria-label="Gym this week">
      <div className="card-top">
        <h2>Gym</h2>
        <span>{weekName(day, today)}</span>
      </div>
      <p className="card-number">
        <b>{workoutsInWeek(planner, day)}</b> of{' '}
        {counted(planner.workoutGoal, 'training day')}
      </p>
      <ul className="card-days">
        {weekOf(day).map((d) => (
          <li key={d} data-on={trained.has(d) || undefined}>
            {weekdayShort(d)}
            {trained.has(d) && <Icon name="check" />}
          </li>
        ))}
      </ul>
      {shown && (
        <p className="card-plan">
          <b>{shown.title}</b> {trainingWhen(shown, today)}
        </p>
      )}
      {planned ? (
        <button type="button" className="add" onClick={() => editTask(planned)}>
          <Icon name="calendar-days" />
          Open the plan
        </button>
      ) : draft ? (
        <Link className="add" to={pathTo.workout(draft.id)}>
          <Icon name="dumbbell" />
          Continue the workout
        </Link>
      ) : next && canStart ? (
        <StartTraining planner={planner} task={next.task} isLink />
      ) : (
        <Link className="add" to={PATHS.gym}>
          <Icon name="dumbbell" />
          Open the gym
        </Link>
      )}
    </section>
  );
}

// Counts up to today whatever day is open, so only the page of today takes a weight.
export function WeightTrend({ planner, day, today }: CardProps) {
  const { units } = useStoredValue(profileStore);
  const { average, count } = weightWeek(planner, today);
  const before = weightWeek(planner, addDays(today, -7)).average;
  return (
    <section className="card" aria-label="Weight trend">
      <div className="card-top">
        <h2>Weight</h2>
        <span>7-day average</span>
      </div>
      <p className="card-number">
        <b>{average === null ? '–' : formatWeight(average, units)}</b>
        {average !== null && ` ${units}`}
      </p>
      <p className="muted">
        {[
          count > 0 ? counted(count, 'measurement') : 'No measurements',
          average !== null &&
            before !== null &&
            `${weightChange(average, before, units)} from the 7 days before`,
        ]
          .filter(Boolean)
          .join('. ')}
      </p>
      {day === today && (
        <WeightForm
          key={`${today}:${units}`}
          day={today}
          saved={planner.weights[today]}
          units={units}
        />
      )}
      <Link className="add" to={PATHS.weight}>
        <Icon name="scale" />
        Open the chart
      </Link>
    </section>
  );
}

export function FocusStats({ planner, day, today }: CardProps) {
  const days = weekOf(day);
  const sessions = planner.focus.filter(({ date }) => days.includes(date));
  const minutes = sessions.reduce((sum, session) => sum + session.minutes, 0);
  return (
    <section className="card" aria-label="Focus statistics">
      <div className="card-top">
        <h2>Focus statistics</h2>
        <span>{weekName(day, today)}</span>
      </div>
      <p className="card-number">
        <b>{focusOn(planner, day)}</b> min{' '}
        {day === today ? 'today' : 'on this day'}
      </p>
      <p className="muted">
        {counted(sessions.length, 'session')} in the week,{' '}
        {lengthLabel(minutes)}
      </p>
    </section>
  );
}

export function YearCard({ today }: CardProps) {
  const { year, passed, total, left } = yearProgress(today);
  return (
    <section className="card" aria-label="Year progress">
      <div className="card-top">
        <h2>{year}</h2>
        <span>{counted(left, 'day')} left</span>
      </div>
      <Bar name="Passed" share={passed / total}>
        {Math.floor((passed / total) * 100)}%
      </Bar>
      <Link className="add" to={PATHS.year}>
        <Icon name="calendar" />
        Open the year
      </Link>
    </section>
  );
}
