import type { ComponentProps } from 'react';
import DayHero from './DayHero.tsx';
import DaySummary from './DaySummary.tsx';
import DayStrip from './DayStrip.tsx';

interface Props extends ComponentProps<typeof DayHero> {
  isBeside: boolean;
}

// The date and the day summary, always above the cards
export default function TodayTop(props: Props) {
  const { isBeside, ...hero } = props;
  const { planner, day, today, isCompact } = hero;
  const Summary = isCompact && !isBeside ? DayStrip : DaySummary;
  return (
    <div className="today-top" data-compact={isCompact || undefined}>
      <DayHero {...hero} />
      <Summary planner={planner} day={day} today={today} />
    </div>
  );
}
