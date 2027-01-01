import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  breakOf,
  changePlanner,
  changeWithUndo,
  endBreak,
  habitColor,
  habitPeriod,
  habitShare,
  habitWeek,
  isArchived,
  saveHabit,
  setWeekGoals,
  type Habit,
  type HabitBreak,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  askHabit,
  editHabit,
  periodWords,
  ruleWords,
} from '@/features/edit-habit/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  counted,
  dayAndMonth,
  longDate,
  mondayOf,
  weekLabel,
} from '@/shared/lib/index.ts';
import { color, Icon, IconButton, Segment } from '@/shared/ui/index.ts';
import PeriodWeeks from './PeriodWeeks.tsx';

interface Props {
  planner: Planner;
  habit: Habit;
  day: string; // the periods end on it
  today: string;
  onOpen: (day: string) => void;
}

const PERIODS = [
  ['7', '7 days'],
  ['30', '30 days'],
  ['90', '90 days'],
  ['year', 'Year'],
] as const;

const breakWords = ({ kind, from, to }: HabitBreak, today: string) =>
  kind === 'archive'
    ? from > today
      ? `Goes to the archive on ${longDate(from)}`
      : `Archived since ${longDate(from)}`
    : from > today
      ? `A pause from ${dayAndMonth(from)} to ${dayAndMonth(to ?? from)}`
      : `Paused until ${longDate(to ?? from)}, that day included`;

export default function HabitCard(props: Props) {
  const { planner, habit, day, today, onOpen } = props;
  const navigate = useNavigate();
  const [length, setLength] = useState<'7' | '30' | '90'>('30');
  const [isListed, setListed] = useState(false);
  const from = addDays(mondayOf(day), -28);
  const days = Array.from({ length: 35 }, (_, i) => addDays(from, i));
  const range = { from: addDays(day, 1 - Number(length)), to: day };
  const period = habitPeriod(planner, habit, range, today);
  const rule = habit.rules.at(-1);
  const pause = breakOf(habit, today);
  const week = habitWeek(planner, habit, day, today);
  const change = (by: (habit: Habit) => Habit) => (plan: Planner) => {
    const known = plan.habits.find(({ id }) => id === habit.id);
    return known ? saveHabit(plan, by(known)) : plan;
  };

  return (
    <section
      id={habit.id}
      tabIndex={-1}
      className="card tinted"
      style={color(habitColor(habit.color))}
      aria-label={habit.name}
    >
      <div className="card-top">
        <h2>
          <i className="dot" /> {habit.name}
        </h2>
        <IconButton
          icon="pencil"
          label={`Edit: ${habit.name}`}
          onClick={() => editHabit(habit)}
        />
      </div>
      {rule && (
        <p className="muted">
          {ruleWords(rule)}
          {rule.from > today && `, from ${longDate(rule.from)}`}
        </p>
      )}
      <div className="habit-heat" aria-hidden="true">
        {days.map((one) => (
          <i
            key={one}
            title={dayAndMonth(one)}
            data-future={one > today || undefined}
            style={color(
              habitColor(habit.color),
              habitShare(planner, habit, one),
            )}
          />
        ))}
      </div>
      <Segment
        label={`Period: ${habit.name}`}
        options={PERIODS}
        value={length}
        onChange={(next) =>
          next === 'year'
            ? void navigate(pathTo.habitYear(habit.id, day))
            : setLength(next)
        }
      />
      <button type="button" className="add" onClick={() => setListed(true)}>
        <Icon name="calendar-days" />
        {counted(period.days, 'day')} done up to {dayAndMonth(day)}
      </button>
      <p className="muted">{periodWords(period)}</p>

      {week?.offer != null && (
        <div className="box strong habit-offer">
          <p>
            The week of {weekLabel(week.monday)} has{' '}
            {counted(week.offer, 'day')} for it, and the goal is {week.usual}.
          </p>
          {[week.offer, week.usual].map((goal) => (
            <button
              type="button"
              key={goal}
              className="btn soft"
              onClick={() =>
                changePlanner(
                  change((known) =>
                    setWeekGoals(known, { [week.monday]: goal }),
                  ),
                )
              }
            >
              {goal === week.usual ? `Keep ${goal}` : `Aim for ${goal}`}
            </button>
          ))}
        </div>
      )}
      {habit.suggest && !isArchived(habit, today) && (
        <div className="box strong habit-offer">
          <p>Workouts do not mark this habit until you set it up.</p>
          <button
            type="button"
            className="btn soft"
            onClick={() => askHabit('link', habit)}
          >
            Set up
          </button>
        </div>
      )}
      {pause && <p className="habit-break">{breakWords(pause, today)}</p>}
      <div className="habit-actions">
        {pause && (
          <button
            type="button"
            className="add"
            aria-label={`${pause.from > today ? 'Cancel' : pause.kind === 'pause' ? 'Resume' : 'Restore'}: ${habit.name}`}
            onClick={() =>
              changeWithUndo(
                change((known) => endBreak(known, pause, today)),
                `“${habit.name}” goes on`,
              )
            }
          >
            <Icon name="play" />
            {pause.from > today
              ? 'Cancel'
              : pause.kind === 'pause'
                ? 'Resume'
                : 'Restore'}
          </button>
        )}
        {!pause && (
          <button
            type="button"
            className="add"
            aria-label={`Pause: ${habit.name}`}
            onClick={() => askHabit('pause', habit)}
          >
            <Icon name="pause" />
            Pause
          </button>
        )}
        {pause?.kind !== 'archive' && (
          <button
            type="button"
            className="add"
            aria-label={`Archive: ${habit.name}`}
            onClick={() => askHabit('archive', habit)}
          >
            <Icon name="archive" />
            Archive
          </button>
        )}
      </div>
      {isListed && (
        <PeriodWeeks
          planner={planner}
          habit={habit}
          range={range}
          today={today}
          onOpen={(one) => {
            setListed(false);
            onOpen(one);
          }}
          onClose={() => setListed(false)}
        />
      )}
    </section>
  );
}
