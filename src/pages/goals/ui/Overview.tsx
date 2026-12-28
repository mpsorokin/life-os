import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  goalYear,
  isGoalActive,
  lastWeighing,
  nextColor,
  usePlanner,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { Icon, PageHead, Segment } from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
import GoalCard from './GoalCard.tsx';
import GoalEditor, { type GoalDraft } from './GoalEditor.tsx';

export default function Overview() {
  const today = useToday();
  const planner = usePlanner(today);
  const navigate = useNavigate();
  const [year, setYear] = useState(() => goalYear(today));
  const newGoal = (): GoalDraft => ({
    year,
    title: '',
    why: '',
    color: nextColor(planner.goals.length),
    steps: [],
  });
  // ?new=weight opens a goal by the weight. The page takes it out of the address, so a
  // reload does not open it again.
  const [params, setParams] = useSearchParams();
  const asked = params.get('new');
  const [edited, setEdited] = useState<GoalDraft | null>(() =>
    asked === 'weight'
      ? {
          ...newGoal(),
          progress: {
            kind: 'value',
            source: 'weight',
            start: lastWeighing(planner)?.kg ?? NaN,
            target: NaN,
            unit: '',
          },
        }
      : null,
  );
  useEffect(() => {
    if (asked !== null) void setParams({}, { replace: true });
  }, [asked, setParams]);
  const goals = planner.goals.filter(
    (goal) => goal.year === year && !goal.completed,
  );
  const active = goals.filter(({ paused }) => !paused);
  const paused = goals.filter((goal) => goal.paused);
  const years = [
    ...new Set([
      goalYear(today) - 1,
      goalYear(today),
      ...planner.goals.map((goal) => goal.year),
    ]),
  ].sort((a, b) => a - b);
  const cards = (list: typeof goals) => (
    <div className="goals">
      {list.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          planner={planner}
          today={today}
          onEdit={() => setEdited(goal)}
        />
      ))}
    </div>
  );

  return (
    <>
      <PageHead
        title={<>Goals for {year}</>}
        about="How far each goal is and what to do next."
      >
        <GoalsTabs />
        <Segment
          label="Year"
          options={years.map((y) => {
            const count = planner.goals.filter(
              (goal) => goal.year === y && isGoalActive(goal),
            ).length;
            return [y, count > 0 ? `${y} · ${count}` : String(y)] as const;
          })}
          value={year}
          onChange={setYear}
        />
        <button
          type="button"
          className="btn"
          onClick={() => setEdited(newGoal())}
        >
          Add goal
        </button>
      </PageHead>
      {active.length === 0 && (
        <div className="card goals-empty">
          <Icon name="target" />
          <p>No active goals for {year}. Two or three are enough.</p>
        </div>
      )}
      {cards(active)}
      {paused.length > 0 && (
        <>
          <h2 className="goals-heading">Paused</h2>
          {cards(paused)}
        </>
      )}
      {edited && (
        <GoalEditor
          draft={edited}
          onClose={() => setEdited(null)}
          // A new goal opens: its steps are the next thing to write down.
          onSaved={(id) => edited.id || void navigate(pathTo.goal(id))}
        />
      )}
    </>
  );
}
