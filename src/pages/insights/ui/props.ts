import type {
  GymMetric,
  PlanChange,
  Planner,
} from '@/entities/planner/index.ts';
import type { WeightUnit } from '@/entities/account/index.ts';
import type { Filter } from '../model/areas.ts';
import type { Period } from '../model/period.ts';

// What every group of reports is made from
export interface GroupProps {
  planner: Planner;
  changes: PlanChange[]; // empty if the browser does not keep them
  since: string | null; // the day the history begins
  times: Map<string, number>; // when tasks were done, see doneTimes()
  period: Period;
  filter: Filter;
  today: string;
  now: Date;
  units: WeightUnit;
  metric: GymMetric; // what exercises are compared by
  onMetric: (metric: GymMetric) => void;
  show: string | null; // the opened list of entries
  onShow: (id: string | null) => void;
}
