import { Link } from 'react-router';
import { newTask } from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { minuteIn, mondayOf, useStoredValue } from '@/shared/lib/index.ts';
import { Icon, Segment } from '@/shared/ui/index.ts';
import { dayLists, nextTimed } from '../../model/cards.ts';
import { useDevice } from '../../model/useDevice.ts';
import { weekFolded } from '../../model/weekFolded.ts';
import DayRibbon from '../DayRibbon.tsx';
import type { CardProps } from './props.ts';
import FreeTime from './FreeTime.tsx';
import FoldedTasks from './FoldedTasks.tsx';
import PagedTasks from './PagedTasks.tsx';

export default function TasksCard(props: CardProps) {
  const { planner, day, today, now, isCompact, timeline } = props;
  const folded = useStoredValue(weekFolded);
  const { tasks, deadlines, ofWeek } = dayLists(planner, day, today);
  // The compact look names the next task in its row, not in the header.
  const next =
    isCompact && day === today
      ? nextTimed(planner, today, minuteIn(today, now))
      : null;
  const DayTasks =
    useDevice() === 'phone' && isCompact ? FoldedTasks : PagedTasks;
  const waiting = ofWeek.filter((task) => !task.done).length;
  return (
    <section className="card agenda">
      <div className="card-top">
        <h2>Tasks</h2>
        <span>
          {tasks.filter((t) => t.done).length} of {tasks.length}
        </span>
        {timeline && (
          <Segment
            label="Schedule view"
            options={[
              [0, 'Agenda'],
              [1, 'Timeline'],
            ]}
            value={Number(timeline.active)}
            onChange={(v) => timeline.show(v === 1)}
          />
        )}
      </div>
      {timeline?.active ? (
        <DayRibbon
          day={day}
          now={now}
          isToday={day === today}
          planner={planner}
          tasks={tasks}
          showNext={timeline.next}
        />
      ) : (
        <>
          {props.showGap && day >= today && <FreeTime {...props} firstOnly />}
          {/* Another day begins from its first page. */}
          <DayTasks
            key={day}
            planner={planner}
            tasks={tasks}
            now={now}
            nextId={next?.task?.id}
          >
            <button type="button" className="add" onClick={() => newTask(day)}>
              <Icon name="plus" />
              Add a task
            </button>
          </DayTasks>
        </>
      )}
      {day <= today && (
        <Link className="add tasks-report" to={pathTo.insights('day', day)}>
          <Icon name="file-text" />
          Day report
        </Link>
      )}
      {deadlines.length > 0 && (
        <section className="today-group" aria-label="Deadlines">
          <h3>
            <Icon name="flag" />
            Deadlines
          </h3>
          <PagedTasks key={day} planner={planner} tasks={deadlines} now={now} />
        </section>
      )}
      <section className="today-group" aria-label="For the week">
        <h3>
          <button
            type="button"
            aria-expanded={!folded}
            onClick={() => weekFolded.set(!folded)}
          >
            <Icon name="calendar-days" />
            For the week
            {waiting > 0 && <span>{waiting}</span>}
            <Icon name={folded ? 'chevron-down' : 'chevron-up'} />
          </button>
        </h3>
        {!folded && (
          <PagedTasks
            key={mondayOf(day)}
            planner={planner}
            tasks={ofWeek}
            now={now}
          >
            <button
              type="button"
              className="add"
              onClick={() => newTask(null, { week: mondayOf(day) })}
            >
              <Icon name="plus" />
              Add for the week
            </button>
          </PagedTasks>
        )}
      </section>
    </section>
  );
}
