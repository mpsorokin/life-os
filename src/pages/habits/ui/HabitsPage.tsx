import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { isArchived, usePlanner } from '@/entities/planner/index.ts';
import { newHabit } from '@/features/edit-habit/index.ts';
import {
  addDays,
  useDayParam,
  useReveal,
  weekLabel,
  weekOf,
} from '@/shared/lib/index.ts';
import { Icon, PageHead, Segment, WeekSwitch } from '@/shared/ui/index.ts';
import { LifestyleTabs } from '@/widgets/section-tabs/index.ts';
import HabitCard from './HabitCard.tsx';
import HabitWeek from './HabitWeek.tsx';
import './habits.css';

const ARCHIVED = 'archived';
const HABIT = 'habit'; // leads to the card of a habit, an archived one too

export default function HabitsPage() {
  const { today, day: asked, openDay } = useDayParam(ARCHIVED, HABIT);
  const [params, setParams] = useSearchParams();
  const planner = usePlanner(today);
  const table = useRef<HTMLDivElement>(null);
  const day = asked > today ? today : asked;
  const days = weekOf(day);
  const last = days[6] ?? day;

  const picked = planner.habits.find(({ id }) => id === params.get(HABIT));
  const archived = planner.habits.filter((habit) => isArchived(habit, today));
  const isOld =
    archived.length > 0 &&
    (params.has(ARCHIVED) ||
      (picked !== undefined && isArchived(picked, today)));
  const habits = isOld
    ? archived
    : planner.habits.filter((habit) => !archived.includes(habit));
  useReveal(picked?.id ?? null);

  const show = (which: 'active' | typeof ARCHIVED) => {
    const next = new URLSearchParams(params);
    next.delete(HABIT);
    if (which === ARCHIVED) next.set(ARCHIVED, '');
    else next.delete(ARCHIVED);
    void setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <>
      <PageHead
        title="Habits"
        about="A missed day resets nothing: we count days, not streaks."
      >
        <LifestyleTabs />
        {archived.length > 0 && (
          <Segment
            label="Which habits"
            options={[
              ['active', 'Active'],
              [ARCHIVED, 'Archived'],
            ]}
            value={isOld ? ARCHIVED : 'active'}
            onChange={show}
          />
        )}
        <WeekSwitch
          label={weekLabel(day)}
          onPrevious={() => openDay(addDays(day, -7))}
          onReset={() => openDay(today)}
          onNext={() => {
            const next = addDays(day, 7);
            openDay(next > today ? today : next);
          }}
          nextDisabled={last >= today}
        />
      </PageHead>
      <div ref={table}>
        {habits.length > 0 && (
          <HabitWeek
            planner={planner}
            habits={habits}
            days={days}
            today={today}
          />
        )}
      </div>
      <div className="habit-cards">
        {habits.map((habit) => (
          <HabitCard
            key={habit.id}
            planner={planner}
            habit={habit}
            day={day}
            today={today}
            onOpen={(next) => {
              openDay(next);
              table.current?.scrollIntoView({ block: 'nearest' });
            }}
          />
        ))}
        {!isOld && (
          <button
            type="button"
            className="habit-new"
            onClick={() => newHabit(today, planner.habits.length)}
          >
            <Icon name="plus" />
            New habit
          </button>
        )}
      </div>
    </>
  );
}
