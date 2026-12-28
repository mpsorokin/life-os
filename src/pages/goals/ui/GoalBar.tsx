import { profileStore } from '@/entities/account/index.ts';
import {
  goalShare,
  percentOf,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate, useStoredValue } from '@/shared/lib/index.ts';
import { ShareBar } from '@/shared/ui/index.ts';
import { progressLabel } from '../model/labels.ts';

// The share of a goal and the numbers behind it. Its colour comes from the card
// around it.
export default function GoalBar(props: { planner: Planner; goal: Goal }) {
  const { planner, goal } = props;
  const { units } = useStoredValue(profileStore);
  const share = goalShare(planner, goal);
  return (
    <>
      <div className="goal-share">
        <ShareBar share={share} />
        <span>{percentOf(share)}%</span>
      </div>
      <p className="goal-numbers">
        {goal.completed
          ? `Completed on ${fullDate(goal.completed.date)}`
          : progressLabel(planner, goal, units)}
      </p>
    </>
  );
}
