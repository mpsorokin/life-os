import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { goalYear, nextColor, usePlanner } from '@/entities/planner/index.ts';
import { toDay, useNow, useReveal } from '@/shared/lib/index.ts';
import { Icon, Segment } from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
import GoalCard from './GoalCard.tsx';
import GoalEditor, { type GoalDraft } from './GoalEditor.tsx';
import './goals.css';

function Goals({ asked }: { asked: string | null }) {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const [year, setYear] = useState(
    () => planner.goals.find(({ id }) => id === asked)?.year ?? goalYear(today),
  );
  const [edited, setEdited] = useState<GoalDraft | null>(null);
  useReveal(asked);
  const goals = planner.goals.filter((goal) => goal.year === year);
  const years = [
    ...new Set([
      goalYear(today) - 1,
      goalYear(today),
      ...planner.goals.map((goal) => goal.year),
    ]),
  ].sort((a, b) => a - b);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Goals for {year}</h1>
          <p className="muted">
            Big things split into steps. Give a step a month or add it to the
            plan.
          </p>
        </div>
        <div className="head-actions">
          <GoalsTabs />
          <Segment
            label="Year"
            options={years.map((y) => [y, String(y)] as const)}
            value={year}
            onChange={setYear}
          />
          <button
            type="button"
            className="btn"
            onClick={() =>
              setEdited({
                year,
                title: '',
                why: '',
                color: nextColor(goals.length),
                steps: [],
              })
            }
          >
            New goal
          </button>
        </div>
      </div>
      {goals.length === 0 && (
        <div className="card goals-empty">
          <Icon name="target" />
          <p>No goals for {year} yet. Two or three are enough.</p>
        </div>
      )}
      <div className="goals">
        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            planner={planner}
            today={today}
            onEdit={() => setEdited(goal)}
          />
        ))}
      </div>
      {edited && <GoalEditor draft={edited} onClose={() => setEdited(null)} />}
    </>
  );
}

// A goal found by search is in the address: ?goal=id. Asked again, the page
// starts over: another year may be open by then.
export default function GoalsPage() {
  const { key } = useLocation();
  const asked = useSearchParams()[0].get('goal');
  return <Goals key={asked && key} asked={asked} />;
}
