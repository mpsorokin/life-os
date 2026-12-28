import { Link } from 'react-router';
import { weightLabel, type WeightUnit } from '@/entities/account/index.ts';
import {
  countGoal,
  goalShare,
  lastWeighing,
  percentOf,
  progressOf,
  weightGoals,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { color, Icon, ShareBar } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  units: WeightUnit;
}

function WeightGoal({ planner, units, goal }: Props & { goal: Goal }) {
  const progress = progressOf(goal);
  if (progress.kind !== 'value') return null;
  const share = goalShare(planner, goal);
  const kilos = (kg: number) => weightLabel(kg, units);
  return (
    <li className="tinted" style={color(goal.color)}>
      <Link to={pathTo.goal(goal.id)}>{goal.title}</Link>
      <p className="weight-share">
        <ShareBar share={share} />
        <b>{percentOf(share)}%</b>
      </p>
      <p>
        {goal.paused && 'Paused. '}
        {countGoal(planner, goal).problem === 'reached'
          ? `The start is the target already, ${kilos(progress.target)}.`
          : `From ${kilos(progress.start)} to ${kilos(progress.target)}.`}
      </p>
    </li>
  );
}

// The goals that go by the weight, and the number they go by
export default function WeightGoals({ planner, units }: Props) {
  const goals = weightGoals(planner);
  const last = lastWeighing(planner);
  return (
    <section className="card weight-goals" aria-label="Goal">
      <h2>{goals.length > 1 ? 'Goals' : 'Goal'}</h2>
      {goals.length > 0 ? (
        <>
          <ul>
            {goals.map((goal) => (
              <WeightGoal
                key={goal.id}
                planner={planner}
                units={units}
                goal={goal}
              />
            ))}
          </ul>
          <p className="muted">
            {last
              ? `Counted by the last measurement, ${weightLabel(last.kg, units)} of ${fullDate(last.day)}, not by the average.`
              : 'Counted by the last measurement. There is none yet, so it stands at the start.'}
          </p>
        </>
      ) : (
        <>
          <p className="muted">
            No goal goes by your weight yet. It takes a value to start from and
            a target, up or down.
          </p>
          <Link className="add" to={PATHS.newWeightGoal}>
            <Icon name="target" />
            Set a target weight
          </Link>
        </>
      )}
    </section>
  );
}
