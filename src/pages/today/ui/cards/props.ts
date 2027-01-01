import type { TodayCard } from '@/entities/account/index.ts';
import type { Planner } from '@/entities/planner/index.ts';

// What every card of Today gets. Lists of what is ahead count from today and say
// so on another day, the rest follow the chosen day.
export interface CardProps {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
  onOpen: (day: string) => void;
  card: TodayCard;
  timeline?: {
    active: boolean;
    show: (active: boolean) => void;
    next: boolean;
  };
  featuredId?: string;
  showGap?: boolean;
  isCompact?: boolean; // the look of the page
}
