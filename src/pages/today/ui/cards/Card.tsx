import type { ComponentType } from 'react';
import type { CardKey } from '@/entities/account/index.ts';
import { tasksOn } from '@/entities/planner/index.ts';
import { FocusCard } from '@/features/focus-timer/index.ts';
import { TopThree } from '@/widgets/top-three/index.ts';
import Countdown from '../Countdown.tsx';
import DayRibbon from '../DayRibbon.tsx';
import HabitList from '../HabitList.tsx';
import Unlocks from '../Unlocks.tsx';
import Course from './Course.tsx';
import Food from './Food.tsx';
import FreeTime from './FreeTime.tsx';
import MiniCalendar from './MiniCalendar.tsx';
import { ComingUp, Deadlines, Inbox, NextUp, Tomorrow } from './plan.tsx';
import {
  FocusStats,
  Goals,
  GymWeek,
  WeekProgress,
  WeightTrend,
  YearCard,
} from './progress.tsx';
import type { CardProps } from './props.ts';
import DayNote from './DayNote.tsx';
import RecentActivity from './RecentActivity.tsx';
import TasksCard from './TasksCard.tsx';
import './cards.css';

const DayLine = ({ planner, day, today, now, card }: CardProps) => (
  <DayRibbon
    planner={planner}
    tasks={tasksOn(planner, day)}
    day={day}
    now={now}
    isToday={day === today}
    showNext={card.next !== false}
  />
);

const NextSteps = ({ planner, day }: CardProps) => (
  <Unlocks planner={planner} tasks={tasksOn(planner, day)} />
);

const VIEWS: Record<CardKey, ComponentType<CardProps>> = {
  dayline: DayLine,
  tasks: TasksCard,
  habits: HabitList,
  focus: FocusCard,
  gym: GymWeek,
  steps: NextSteps,
  countdown: Countdown,
  free: FreeTime,
  next: NextUp,
  coming: ComingUp,
  deadlines: Deadlines,
  tomorrow: Tomorrow,
  inbox: Inbox,
  priorities: TopThree,
  notes: DayNote,
  week: WeekProgress,
  goals: Goals,
  course: Course,
  focusStats: FocusStats,
  weight: WeightTrend,
  food: Food,
  calendar: MiniCalendar,
  year: YearCard,
  activity: RecentActivity,
};

export default function Card(props: CardProps) {
  const View = VIEWS[props.card.key];
  return <View {...props} />;
}
