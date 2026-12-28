import { whenLabel } from '@/features/edit-task/index.ts';
import { dueLabel, percentOf, type Task } from '@/entities/planner/index.ts';
import {
  counted,
  dayAndMonth,
  planDay,
  WEEKDAY_LABELS,
} from '@/shared/lib/index.ts';
import { AsTable, Columns, Legend } from '@/shared/ui/index.ts';
import { dayReport } from '../model/day.ts';
import {
  against,
  coverage,
  oneDigit,
  type Fact,
  type Row,
} from '../model/facts.ts';
import { bucketsOf, isIn, isOneDay, type Range } from '../model/period.ts';
import {
  deadlinesIn,
  movesIn,
  overdueIn,
  tasksIn,
  weekdaysOf,
  type PlannedTask,
} from '../model/tasks.ts';
import DayGantt from './DayGantt.tsx';
import DayTasks from './DayTasks.tsx';
import Facts from './Facts.tsx';
import type { GroupProps } from './props.ts';

const countDone = (list: PlannedTask[]) =>
  list.filter(({ task }) => task.done).length;

// A task done before the history began has no day of its own.
const stateOf = ({ task, doneAt }: PlannedTask) =>
  !task.done
    ? 'open'
    : doneAt === undefined
      ? 'done, when is not known'
      : `done on ${dayAndMonth(planDay(doneAt))}`;

const placeOf = ({ date, week, someday }: Task) =>
  whenLabel({ date, week, someday, time: null });

export default function Productivity(props: GroupProps) {
  const { planner, changes, since, times, period, filter, now } = props;
  const { before } = period;
  const planned = tasksIn(planner, period, times, filter);
  const earlier = tasksIn(planner, before, times, filter);
  const done = countDone(planned);
  const weekly = planned.filter((item) => item.weekly);
  const overdue = overdueIn(planner, planned, period, filter, now);
  const isKnown = (range: Range) => coverage(since, range) !== 'none';
  const partly =
    coverage(since, period) === 'part'
      ? ' The history covers only a part of the period.'
      : '';
  const moves = movesIn(planner, changes, period, filter);
  const movesBefore = movesIn(planner, changes, before, filter).length;
  const kept = deadlinesIn(planner, times, period, filter);
  const keptBefore = deadlinesIn(planner, times, before, filter);
  const inTime = (list: typeof kept) => list.filter((item) => item.inTime);

  const taskRow = (item: PlannedTask): Row => ({
    id: `${item.day}/${item.task.id}`,
    day: item.day,
    title: item.task.title,
    note: [item.weekly && 'for the whole week', stateOf(item)]
      .filter(Boolean)
      .join(', '),
    task: item.task,
  });
  const facts: Fact[] = [
    {
      id: 'done',
      name: 'Tasks done',
      value: planned.length > 0 ? `${done} of ${planned.length}` : null,
      none: 'No plan',
      about: [
        planned.length > 0 && `${percentOf(done / planned.length)}%`,
        earlier.length > 0
          ? against(done, countDone(earlier))
          : 'no plan for the period before',
      ]
        .filter(Boolean)
        .join('. '),
      formula:
        'Tasks that are done, out of all that stand on the days of the period now. A task for a whole week counts on the day it was done, an open one at the end of its week. What was put off to another day is counted there, see Put off.',
      rows: planned.map(taskRow),
    },
    {
      id: 'overdue',
      name: 'Open and overdue',
      value: String(overdue.length),
      about: 'As of now',
      formula:
        'Open tasks of the period whose day or week has passed, and tasks whose deadline was in the period and is missed.',
      rows: overdue.map((item) => ({
        ...taskRow(item),
        note: [placeOf(item.task), item.task.due && dueLabel(item.task.due)]
          .filter(Boolean)
          .join(', '),
      })),
    },
    {
      id: 'moves',
      name: 'Put off',
      value: isKnown(period) ? counted(moves.length, 'time') : null,
      about: isKnown(period)
        ? [
            planned.length > 0 &&
              `${oneDigit(moves.length / planned.length)} on average for ${counted(planned.length, 'planned task')}`,
            against(
              moves.length,
              coverage(since, before) === 'all' ? movesBefore : null,
            ),
          ]
            .filter(Boolean)
            .join('. ')
        : 'The history of changes had not begun yet',
      formula: `Moves to a later day or week, or out of the plan, made in the period. A move that was undone does not count. The average is the moves over the tasks of the period.${partly}`,
      rows: moves.map(({ id, day, named, from, to }) => ({
        id,
        day,
        title: named.title,
        note: `from ${whenLabel({ date: from.date, week: from.week ?? undefined, time: null })} to ${whenLabel({ date: to.date, week: to.week ?? undefined, someday: to.someday, time: null })}`,
        task: named.task,
      })),
    },
    {
      id: 'deadlines',
      name: 'Done by the deadline',
      value:
        kept.length > 0 ? `${inTime(kept).length} of ${kept.length}` : null,
      none: isKnown(period) ? 'No such tasks' : undefined,
      about: keptBefore.length
        ? `${inTime(keptBefore).length} of ${keptBefore.length} before`
        : undefined,
      formula: `Tasks with a deadline that were done in the period: those done in time, out of all of them. Only tasks whose moment of completion is known count.${partly}`,
      rows: kept.map(({ task, day, inTime: isKept }) => ({
        id: task.id,
        day,
        title: task.title,
        note: `${dueLabel(task.due ?? { date: day, time: null })}, ${isKept ? 'in time' : 'late'}`,
        task,
      })),
    },
  ];

  const numbers = (
    <Facts facts={facts} show={props.show} onShow={props.onShow} />
  );
  // One day has no columns to draw, its tasks are listed and drawn by the hour.
  if (isOneDay(period)) {
    const day = period.from;
    const report = dayReport(planner, day, times, filter);
    return (
      <>
        <DayTasks planner={planner} report={report} />
        {numbers}
        <DayGantt planner={planner} day={day} report={report} />
      </>
    );
  }

  const dated = planned.filter((item) => !item.weekly);
  const buckets = bucketsOf(period).map((bucket) => {
    const own = dated.filter(({ day }) => isIn(bucket, day));
    return { ...bucket, plan: own.length, value: countDone(own) };
  });
  const weekdays = weekdaysOf(planned, period);
  const share = ({ done: part, total }: { done: number; total: number }) =>
    total > 0 ? part / total : 0;

  return (
    <>
      {numbers}
      <section className="card" aria-label="Planned and done">
        <h2>Planned and done</h2>
        {dated.length === 0 ? (
          <p className="muted">No tasks on the days of this period.</p>
        ) : (
          <>
            <Columns
              label={`Tasks by the day they are planned for: ${countDone(dated)} of ${dated.length} done`}
              columns={buckets.map(({ name, title, plan, value }) => ({
                name,
                title,
                plan,
                value,
                text: `${value} of ${plan}`,
              }))}
              scale={String}
            >
              <Legend names={['Planned', 'Done']} />
            </Columns>
            <AsTable
              label="Planned and done, table"
              head={['Days', 'Planned', 'Done']}
              rows={buckets.map(({ title, plan, value }) => [
                title,
                plan,
                value,
              ])}
            />
          </>
        )}
        <p className="muted">
          By the day a task is planned for, whenever it was done.
          {weekly.length > 0 &&
            ` Tasks for a whole week are not here: ${countDone(weekly)} of ${weekly.length} done.`}
        </p>
      </section>
      <section className="card" aria-label="Days of the week">
        <h2>Days of the week</h2>
        {weekdays ? (
          <>
            <Columns
              label="Share of tasks done by the day of the week"
              columns={weekdays.days.map((day) => ({
                name: WEEKDAY_LABELS[day.weekday - 1] ?? '',
                title: WEEKDAY_LABELS[day.weekday - 1] ?? '',
                value: share(day),
                text: day.total
                  ? `${percentOf(share(day))}%, ${day.done} of ${day.total}`
                  : 'no tasks',
              }))}
              scale={(most) => `${percentOf(most)}%`}
            />
            <AsTable
              label="Days of the week, table"
              head={['Day', 'Done', 'Planned', 'Share']}
              rows={weekdays.days.map((day) => [
                WEEKDAY_LABELS[day.weekday - 1] ?? '',
                day.done,
                day.total,
                day.total ? `${percentOf(share(day))}%` : '–',
              ])}
            />
            <p className="muted">
              {weekdays.best.length > 0 &&
                `Best so far: ${weekdays.best.map(({ weekday }) => WEEKDAY_LABELS[weekday - 1]).join(', ')}. `}
              Counted over {counted(dated.length, 'task')}.
            </p>
          </>
        ) : (
          <p className="muted">
            Not enough data: it takes two weeks and ten tasks with a day.
          </p>
        )}
      </section>
    </>
  );
}
