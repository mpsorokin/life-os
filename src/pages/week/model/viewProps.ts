import type { Planner, Task } from '@/entities/planner/index.ts';
import type { CalendarSettings } from '@/entities/account/index.ts';

export interface ViewProps {
  planner: Planner;
  day: string;
  today: string;
  now: Date;
  calendar: CalendarSettings;
  // Without the completed ones if the settings hide them
  visible: (tasks: Task[]) => Task[];
  // Whether there is something to see on this day
  hasPlans: (day: string) => boolean;
}
