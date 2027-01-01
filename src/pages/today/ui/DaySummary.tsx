import type { Planner } from '@/entities/planner/index.ts';
import { PHONE, useMedia } from '@/shared/lib/index.ts';
import { shareStyle } from '@/shared/ui/index.ts';
import { DayLoad } from '@/widgets/day-load/index.ts';
import { summaryOf } from '../model/summary.ts';
import SummaryLinks from './SummaryLinks.tsx';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

export default function DaySummary({ planner, day, today }: Props) {
  const { total, isAhead, share, tasks, habits, focus, about } = summaryOf(
    planner,
    day,
    today,
  );
  const isPhone = useMedia(PHONE);
  const links = <SummaryLinks day={day} today={today} />;
  return (
    <section className="card summary" aria-label="Day summary">
      <div className="summary-title">
        <h2>Day progress</h2>
        {!isPhone && links}
      </div>
      <div className="summary-ring" style={shareStyle(share)}>
        <b>
          {total === 0 ? '–' : isAhead ? total : `${Math.round(share * 100)}%`}
        </b>
        <span>{total === 0 ? 'no plan' : isAhead ? 'planned' : 'done'}</span>
      </div>
      <ul>
        <li>
          <b>
            {tasks.done}/{tasks.total}
          </b>
          tasks
        </li>
        <li>
          <b>
            {habits.done}/{habits.total}
          </b>
          habits
        </li>
        <li>
          <b>{focus} min</b>
          focus
        </li>
      </ul>
      {!isPhone && <p>{about}</p>}
      <DayLoad planner={planner} day={day} isFolded>
        {isPhone && (
          <>
            <p>{about}</p>
            {links}
          </>
        )}
      </DayLoad>
    </section>
  );
}
