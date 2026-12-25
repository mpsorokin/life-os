import { useEffect, useState } from 'react';
import {
  readLatest,
  type Goal,
  type PlanChange,
  type Planner,
} from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { goalHistory } from '../model/history.ts';

const READ = 1000; // changes of the whole plan, the latest ones
const SHOWN = 6;

// Steps, milestones and records of the goal, newest first. Hidden while empty.
export default function GoalHistory(props: { goal: Goal; planner: Planner }) {
  const { goal, planner } = props;
  const [changes, setChanges] = useState<PlanChange[]>([]);
  const [all, setAll] = useState(false);
  // Every change of the plan adds a record.
  useEffect(() => {
    let current = true;
    readLatest(READ).then(
      (latest) => current && setChanges(latest),
      () => {}, // without a history only the records are shown
    );
    return () => {
      current = false;
    };
  }, [planner]);
  const news = goalHistory(planner, goal, changes);
  if (news.length === 0) return null;
  return (
    <section
      id="history"
      tabIndex={-1}
      className="card"
      aria-label="Recent progress"
    >
      <h2>Recent progress</h2>
      <ul className="goal-rows">
        {news.slice(0, all ? undefined : SHOWN).map((row) => (
          <li key={row.id}>
            <b>{row.title}</b>
            <span>
              {row.what}, {fullDate(row.day)}
            </span>
          </li>
        ))}
      </ul>
      {!all && news.length > SHOWN && (
        <button type="button" className="add" onClick={() => setAll(true)}>
          Show all: {news.length}
        </button>
      )}
    </section>
  );
}
