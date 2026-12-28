import { findTask, spanLabel, type Planner } from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, hourLabel, minuteOf, type Span } from '@/shared/lib/index.ts';
import { AsTable, Columns } from '@/shared/ui/index.ts';
import { areaLook } from '../model/areas.ts';
import { against, minutesLabel, type Fact, type Row } from '../model/facts.ts';
import { comparePlan, planReport } from '../model/plan.ts';
import {
  timeReport,
  type FocusItem,
  type Piece,
  type WorkoutTime,
} from '../model/time.ts';
import Facts from './Facts.tsx';
import PlanAndFact from './PlanAndFact.tsx';
import type { GroupProps } from './props.ts';

const clock = ({ start, end }: Span) =>
  spanLabel({ start: minuteOf(start), end: minuteOf(end) });

const LENGTHS: [name: string, from: number, to: number][] = [
  ['Under 25 min', 0, 25],
  ['25 to 49 min', 25, 50],
  ['50 min and more', 50, Infinity],
];

const HOURS_FROM = 60; // minutes: less than that shows no habit

function rowsOf(planner: Planner) {
  const titleOf = ({ entry, area }: Piece) =>
    entry.note ||
    (entry.task && findTask(planner, entry.task)?.title) ||
    areaLook(planner, area).name;
  return {
    titleOf,
    piece: (piece: Piece): Row => ({
      id: `${piece.entry.id}/${piece.day}`,
      day: piece.day,
      title: titleOf(piece),
      note: [
        minutesLabel(piece.minutes),
        clock(piece),
        areaLook(planner, piece.area).name,
        piece.entry.invoice && 'billed',
      ]
        .filter(Boolean)
        .join(', '),
      to: pathTo.entry(piece.entry.id, piece.entry.date),
    }),
    workout: ({ workout, state }: WorkoutTime): Row => ({
      id: workout.id,
      day: workout.date,
      title: workout.name,
      note:
        state === 'unknown'
          ? 'Workout, its length is not known'
          : `Workout, ${minutesLabel(workout.minutes ?? 0)}${state === 'tracked' ? ', not added: its time is tracked' : ''}`,
      to: pathTo.workout(workout.id),
    }),
    focus: ({ session, parts }: FocusItem, today: string): Row => {
      const inside = parts.reduce((sum, { minutes }) => sum + minutes, 0);
      const { start, end, task } = session;
      return {
        id: session.id,
        day: session.date,
        title: (task && findTask(planner, task)?.title) || 'Focus',
        note: [
          minutesLabel(session.minutes),
          start !== undefined && end !== undefined
            ? `${clock({ start, end })}, ${inside >= 1 ? `${minutesLabel(inside)} inside tracked time` : 'out of tracked time'}`
            : 'the hour is not known',
        ].join(', '),
        to: pathTo.day(session.date, today),
      };
    },
  };
}

export default function Time(props: GroupProps) {
  const { planner, changes, since, times, period, filter, today } = props;
  const time = timeReport(planner, period, filter);
  const earlier = timeReport(planner, period.before, filter);
  const plan = planReport(planner, changes, since, period, filter, times);
  const comparison = comparePlan(plan, time);
  const rows = rowsOf(planner);
  const { focus, focusTotal, focusInside, pieces, workouts, clashes } = time;
  const hasTime = pieces.length + workouts.length > 0;

  const facts: Fact[] = [
    {
      id: 'time',
      name: 'Time spent',
      value: hasTime ? minutesLabel(time.total) : null,
      none: 'Nothing tracked',
      about: against(
        hasTime ? time.total : null,
        earlier.pieces.length + earlier.workouts.length > 0
          ? earlier.total
          : null,
        minutesLabel,
      ),
      formula:
        'Finished time entries and workouts whose length was written down. An entry over midnight is divided between its days. Focus is not added: it is a part of the work. Choose an entry to correct it in Work, Time.',
      rows: [...pieces.map(rows.piece), ...workouts.map(rows.workout)],
    },
    {
      id: 'focus',
      name: 'Focus',
      value: focus.length > 0 ? minutesLabel(focusTotal) : null,
      none: 'No sessions',
      about: [
        focus.length > 0 &&
          `${counted(focus.length, 'session')}, ${minutesLabel(focusTotal / focus.length)} on average, ${minutesLabel(focusInside)} inside tracked time`,
        against(
          focus.length > 0 ? focusTotal : null,
          earlier.focus.length > 0 ? earlier.focusTotal : null,
          minutesLabel,
        ),
      ]
        .filter(Boolean)
        .join('. '),
      formula:
        'Minutes of the focus sessions without their pauses. A session inside tracked time shows how concentrated that work was and adds nothing to it. Older sessions do not know their hour.',
      rows: focus.map((item) => rows.focus(item, today)),
    },
  ];

  const areaFacts = comparison.rows.map(
    ({ area, plan: planned, actual }): Fact => ({
      id: `area:${area}`,
      name: areaLook(planner, area).name,
      value: `${minutesLabel(planned)} planned, ${minutesLabel(actual)} spent`,
      formula:
        'What was planned at the start of each week and what was spent. A task belongs to its project or, without one, to its direction. Tracked time without a project and a task is unassigned.',
      rows: [
        ...plan.items
          .filter((item) => item.area === area)
          .map((item) => ({
            id: item.id,
            day: item.day,
            title: item.title,
            note: `Planned: ${minutesLabel(item.minutes)}${item.guess ? ', not estimated' : ''}${item.later ? ', added later' : ''}`,
            task: findTask(planner, item.task),
          })),
        ...pieces.filter((piece) => piece.area === area).map(rows.piece),
        ...(area === 'dir:gym' ? workouts.map(rows.workout) : []),
      ],
    }),
  );
  const clashFact: Fact = {
    id: 'clashes',
    name: 'Overlapping entries',
    value: null,
    formula:
      'Entries that take the same time. Correct one of the two, or delete it.',
    rows: clashes.flatMap(({ first, second, minutes }) =>
      [first, second].map((piece, i) => ({
        ...rows.piece(piece),
        id: `${first.entry.id}/${second.entry.id}/${first.day}/${i}`,
        note: `${clock(piece)}, ${minutesLabel(minutes)} together with ${rows.titleOf(i === 0 ? second : first)}`,
      })),
    ),
  };

  const tracked = time.hours.reduce((sum, minutes) => sum + minutes, 0);
  const busy = time.hours.flatMap((minutes, hour) => (minutes > 0 ? hour : []));
  const [firstHour = 0, lastHour = 0] = [busy[0], busy.at(-1)];
  const hours = time.hours
    .map((minutes, hour) => ({ minutes, hour }))
    .slice(Math.min(firstHour, 8), Math.max(lastHour, 19) + 1);
  const top = Math.max(...time.hours);
  const hourTitle = (hour: number) =>
    `${hourLabel(hour * 60)}–${hourLabel((hour + 1) * 60)}`;

  return (
    <>
      <PlanAndFact
        planner={planner}
        plan={plan}
        time={time}
        comparison={comparison}
        since={since}
        onShow={props.onShow}
      />
      <Facts
        facts={facts}
        others={[...areaFacts, clashFact]}
        show={props.show}
        onShow={props.onShow}
      />
      <section className="card" aria-label="Hours of the day">
        <h2>Hours of the day</h2>
        {tracked < HOURS_FROM ? (
          <p className="muted">
            Not enough data: it takes at least an hour of tracked time.
          </p>
        ) : (
          <>
            <Columns
              label={`Tracked time by the hour of the day, most of it at ${hourTitle(time.hours.indexOf(top))}`}
              columns={hours.map(({ hour, minutes }) => ({
                name: hourLabel(hour * 60),
                title: hourTitle(hour),
                value: minutes,
                text: minutesLabel(minutes),
              }))}
              scale={minutesLabel}
              allNames
            />
            <AsTable
              label="Hours of the day, table"
              head={['Hour', 'Tracked']}
              rows={hours.map(({ hour, minutes }) => [
                hourTitle(hour),
                minutesLabel(minutes),
              ])}
            />
            <p className="muted">
              Most work at {hourTitle(time.hours.indexOf(top))}. Counted over{' '}
              {counted(
                new Set(pieces.map(({ entry }) => entry.id)).size,
                'entry',
                'entries',
              )}
              .
            </p>
          </>
        )}
      </section>
      {focus.length > 0 && (
        <section className="card" aria-label="Length of focus">
          <h2>Length of focus</h2>
          <table className="number-table plan-table">
            <thead>
              <tr>
                <th scope="col">Session</th>
                <th scope="col">Sessions</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {LENGTHS.map(([name, from, to]) => {
                const own = focus.filter(
                  ({ session: { minutes } }) => minutes >= from && minutes < to,
                );
                return (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{own.length}</td>
                    <td>
                      {minutesLabel(
                        own.reduce(
                          (sum, { session }) => sum + session.minutes,
                          0,
                        ),
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
