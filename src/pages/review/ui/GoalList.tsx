import { Link } from 'react-router';
import {
  changePlanner,
  changeReview,
  chooseFor,
  goalWeek,
  isIdle,
  lengthLabel,
  nextPart,
  openGoals,
  openMilestones,
  planNext,
  progressOf,
  taskOfStep,
  unplanNext,
  weekOfTask,
  type Goal,
  type GoalPart,
} from '@/entities/planner/index.ts';
import { MAX_GOALS, todayStore } from '@/entities/account/index.ts';
import { whenLabel } from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  counted,
  dayAndMonth,
  PHONE,
  uid,
  useMedia,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { color } from '@/shared/ui/index.ts';
import type { StepProps } from './props.ts';

// “2 steps done: Update my CV, Get an offer”
function newsOf({ planner, review }: StepProps, goal: Goal): string {
  const week = goalWeek(planner, goal, review);
  if (isIdle(week)) return 'Nothing in this week';
  const { steps, tasks, records, counted: times } = week;
  const progress = progressOf(goal);
  return [
    steps.length > 0 &&
      `${counted(steps.length, 'step')} done: ${steps.map(({ text }) => text).join(', ')}`,
    steps.length === 0 && tasks > 0 && `${counted(tasks, 'task')} done`,
    records > 0 && counted(records, 'record'),
    times > 0 &&
      (progress.kind === 'duration'
        ? lengthLabel(times)
        : counted(
            times,
            progress.kind === 'frequency' && progress.count === 'days'
              ? 'day'
              : 'time',
          )),
  ]
    .filter(Boolean)
    .join('; ');
}

// The next step of a goal: one press puts it into the next week
function StepButton(props: StepProps & { part: GoalPart }) {
  const { planner, after, review, next, part } = props;
  const task = taskOfStep(after, part.link); // the one it will have
  const known = taskOfStep(planner, part.link); // the one it has now
  const plan = review.plans.find(({ id }) => id === task?.id);
  const isChosen =
    known !== undefined &&
    ['next', 'day'].includes(review.choices[known.id]?.to ?? '');
  const isThere = task !== undefined && weekOfTask(task) === next;
  return (
    <div className="review-step">
      <p>
        Next: <b>{part.text}</b>
        {task && ` (${whenLabel({ ...task, time: null })})`}
      </p>
      {!isThere ? (
        <button
          type="button"
          className="review-button"
          aria-label={`Plan for next week: ${part.text}`}
          onClick={() =>
            changePlanner((p) =>
              planNext(
                p,
                review.id,
                known ? { id: known.id } : { id: uid(), link: part.link },
              ),
            )
          }
        >
          Plan for next week
        </button>
      ) : (
        (plan ?? isChosen) && (
          <button
            type="button"
            className="review-button"
            aria-label={`Take back: ${part.text}`}
            onClick={() =>
              changePlanner((p) =>
                plan
                  ? unplanNext(p, review.id, plan.id)
                  : chooseFor(p, review.id, [task.id], null),
              )
            }
          >
            Take back
          </button>
        )
      )}
    </div>
  );
}

// Goals pinned to Today come first and offer a step. Without pinned ones it is
// the first three, as on Today.
export default function GoalList(props: StepProps) {
  const { planner, after, review, today } = props;
  const layout =
    useStoredValue(todayStore)[useMedia(PHONE) ? 'phone' : 'desktop'];
  const ids = layout.find(({ key }) => key === 'goals')?.goals ?? [];
  const goals = openGoals(planner, today);
  const pinned = ids.flatMap(
    (id) => goals.find((goal) => goal.id === id) ?? [],
  );
  const first = pinned.length > 0 ? pinned : goals.slice(0, MAX_GOALS);
  const others = goals.filter((goal) => !first.includes(goal));
  const milestones = openMilestones(planner);

  return (
    <section className="card" aria-label="Goals">
      <h2>Goals</h2>
      {goals.length === 0 && <p className="muted">No open goals.</p>}
      <ul className="review-goals">
        {[...first, ...others].map((goal) => {
          const part = first.includes(goal) ? nextPart(after, goal) : null;
          const milestone = milestones.find(
            (other) => other.goal.id === goal.id,
          )?.milestone;
          return (
            <li key={goal.id} className="tinted" style={color(goal.color)}>
              <Link to={pathTo.goal(goal.id)}>
                <i className="dot" />
                {goal.title}
              </Link>
              <p className="muted">{newsOf(props, goal)}</p>
              {milestone && (
                <label>
                  <span>
                    {milestone.title}
                    {milestone.date < today &&
                      `, overdue since ${dayAndMonth(milestone.date)}`}
                  </span>
                  <input
                    type="date"
                    aria-label={`Date of the milestone: ${milestone.title}`}
                    value={review.milestones[milestone.id] ?? milestone.date}
                    onChange={({ target: { value } }) => {
                      if (value)
                        changePlanner((p) =>
                          changeReview(p, review.id, (draft) => ({
                            milestones: {
                              ...draft.milestones,
                              [milestone.id]: value,
                            },
                          })),
                        );
                    }}
                  />
                </label>
              )}
              {part &&
                (part.waits.length > 0 ? (
                  <p className="muted">
                    Next: {part.text}, first {part.waits.join(', ')}
                  </p>
                ) : (
                  <StepButton {...props} part={part} />
                ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
