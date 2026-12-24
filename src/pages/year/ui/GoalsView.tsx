import { useState } from 'react';
import { COLORS, goalYear, usePlanner } from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import GoalCard from './GoalCard.tsx';
import GoalEditor, { type GoalDraft } from './GoalEditor.tsx';
import YearTabs from './YearTabs.tsx';
import './goals.css';

export default function GoalsView() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const [year, setYear] = useState(() => goalYear(today));
  const [edited, setEdited] = useState<GoalDraft | null>(null);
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
          <h1>Цели на {year}</h1>
          <p className="muted">
            Большое разбито на шаги. Шаг можно отдать месяцу и добавить в план.
          </p>
        </div>
        <div className="head-actions">
          <YearTabs />
          <div className="segment" role="group" aria-label="Год">
            {years.map((y) => (
              <button
                type="button"
                key={y}
                aria-pressed={y === year}
                onClick={() => setYear(y)}
              >
                {y}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            onClick={() =>
              setEdited({
                year,
                title: '',
                why: '',
                color: COLORS[goals.length % COLORS.length]?.[1] ?? '#6b45b8',
                steps: [],
              })
            }
          >
            Новая цель
          </button>
        </div>
      </div>
      {goals.length === 0 && (
        <div className="card goals-empty">
          <Icon name="target" />
          <p>На {year} год целей пока нет. Хватит двух или трёх.</p>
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
