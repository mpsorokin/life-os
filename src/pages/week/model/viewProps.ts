import type { Planner } from '@/entities/planner/index.ts';

export interface ViewProps {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
}
