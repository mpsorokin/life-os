import { Link } from 'react-router';
import {
  dayTotal,
  focusOn,
  habitsOn,
  isHabitDone,
  tasksOn,
  type Planner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, PHONE, useMedia } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { DayLoad } from '@/widgets/day-load/index.ts';
import { totalLabel } from '../model/cards.ts';

interface Props {
  planner: Planner;
  day: string;
  today: string;
}

// Only the chosen day. What belongs to a week has its own cards.
export default function DaySummary({ planner, day, today }: Props) {
  const { done, total } = dayTotal(planner, day);
  const tasks = tasksOn(planner, day);
  const habits = habitsOn(planner, day);
  // Before the day comes there is a plan, not a score.
  const ahead = day > today && done === 0;
  const share = total === 0 ? 0 : done / total;
  const isPhone = useMedia(PHONE);
  const about = (
    <p>
      {ahead && total > 0
        ? `${counted(total, 'thing')} planned.`
        : totalLabel(planner, day)}
    </p>
  );
  const insights = day <= today && (
    <div className="summary-links">
      <Link className="add" to={pathTo.insights('7', day)}>
        <Icon name="chart" />
        Insights
      </Link>
      <Link className="add" to={pathTo.insights('day', day)}>
        <Icon name="file-text" />
        Day report
      </Link>
    </div>
  );
  return (
    <section className="card summary" aria-label="Day summary">
      <h2>Day summary</h2>
      <div className="summary-ring" style={shareStyle(share)}>
        <b>
          {total === 0 ? '–' : ahead ? total : `${Math.round(share * 100)}%`}
        </b>
        <span>{total === 0 ? 'no plan' : ahead ? 'planned' : 'done'}</span>
      </div>
      <ul>
        <li>
          <b>
            {tasks.filter((t) => t.done).length}/{tasks.length}
          </b>
          tasks
        </li>
        <li>
          <b>
            {habits.filter((h) => isHabitDone(planner, h, day)).length}/
            {habits.length}
          </b>
          habits
        </li>
        <li>
          <b>{focusOn(planner, day)}</b>
          focus min
        </li>
      </ul>
      {!isPhone && about}
      <DayLoad planner={planner} day={day} isFolded={isPhone}>
        {isPhone && (
          <>
            {about}
            {insights}
          </>
        )}
      </DayLoad>
      {!isPhone && insights}
    </section>
  );
}
