import type { Planner, Task } from '@/entities/planner/index.ts';
import DayHero from './DayHero.tsx';
import DaySummary from './DaySummary.tsx';
import DayStrip from './DayStrip.tsx';

interface Props {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
  isCompact: boolean;
  isBeside: boolean; // the summary stands next to the tasks, not here
  inSight?: Task[]; // the tasks that the header need not name
  onOpen: (day: string) => void;
  onStart?: () => void;
}

// The date and the day summary, always above the cards
export default function TodayTop(props: Props) {
  const { planner, day, today, isCompact, isBeside, ...hero } = props;
  const Summary = isCompact ? DayStrip : DaySummary;
  return (
    <div className="today-top" data-compact={isCompact || undefined}>
      <DayHero
        {...hero}
        planner={planner}
        day={day}
        today={today}
        isCompact={isCompact}
      />
      {!isBeside && <Summary planner={planner} day={day} today={today} />}
    </div>
  );
}
