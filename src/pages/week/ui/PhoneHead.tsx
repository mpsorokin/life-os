import type { ReactNode } from 'react';
import type { Planner } from '@/entities/planner/index.ts';
import { addDays, monthStart } from '@/shared/lib/index.ts';
import { IconButton } from '@/shared/ui/index.ts';
import { PlannerTabs } from '@/widgets/section-tabs/index.ts';
import WeekMenu from './WeekMenu.tsx';

interface Props {
  planner: Planner;
  title: string;
  about: ReactNode;
  printed: string; // the name of the printed file
  isMonth: boolean;
  day: string;
  today: string;
  onOpen: (day: string) => void;
}

// The top of the plan on a phone in three lines: the period between its arrows, how much
// of it is done, the scales with the inbox
export default function PhoneHead(props: Props) {
  const { planner, title, about, printed, isMonth, day, today, onOpen } = props;
  const name = isMonth ? 'month' : 'week';
  const open = (by: -1 | 1) =>
    onOpen(isMonth ? monthStart(day, by) : addDays(day, 7 * by));
  return (
    <div className="page-head plan-head">
      <div className="plan-period">
        <IconButton
          icon="chevron-left"
          label={`Previous ${name}`}
          onClick={() => open(-1)}
        />
        <h1>{title}</h1>
        <IconButton
          icon="chevron-right"
          label={`Next ${name}`}
          onClick={() => open(1)}
        />
        <WeekMenu name={printed} />
      </div>
      <div className="plan-about">
        <p className="muted">{about}</p>
        <button type="button" className="add" onClick={() => onOpen(today)}>
          This {name}
        </button>
      </div>
      <div className="head-actions">
        <PlannerTabs planner={planner} isBrief />
      </div>
    </div>
  );
}
