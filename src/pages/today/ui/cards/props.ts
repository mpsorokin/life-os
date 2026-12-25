import type { TodayCard } from '@/entities/account/index.ts';
import type { Planner } from '@/entities/planner/index.ts';

// What every card of Today gets. Cards about the future count from today, the
// rest follow the chosen day.
export interface CardProps {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
  onOpen: (day: string) => void;
  card: TodayCard;
}
