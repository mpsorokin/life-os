import { useState } from 'react';
import {
  allMilestones,
  isGoalActive,
  milestoneStatus,
  usePlanner,
  type MilestoneStatus,
} from '@/entities/planner/index.ts';
import {
  CountdownEditor,
  editCountdown,
  newCountdown,
} from '@/features/edit-countdown/index.ts';
import { addDays, fullDate, useToday } from '@/shared/lib/index.ts';
import { Icon, PageHead } from '@/shared/ui/index.ts';
import { GoalsTabs } from '@/widgets/section-tabs/index.ts';
import { newMilestone, type MilestoneDraft } from '../model/milestoneDraft.ts';
import MilestoneEditor from './MilestoneEditor.tsx';
import { STATUS } from '../model/labels.ts';
import MilestoneItem from './MilestoneItem.tsx';

const ORDER: MilestoneStatus[] = ['overdue', 'soon', 'upcoming', 'completed'];

export default function Milestones() {
  const today = useToday();
  const planner = usePlanner(today);
  const [only, setOnly] = useState('');
  const [edited, setEdited] = useState<MilestoneDraft | null>(null);
  const all = allMilestones(planner);
  // A goal that has lost its last milestone is no longer in the list.
  const goals = planner.goals.filter((goal) =>
    all.some((other) => other.goal === goal),
  );
  const chosen = goals.some(({ id }) => id === only) ? only : '';
  const shown = all.filter(({ goal }) => !chosen || goal.id === chosen);
  const active = planner.goals.filter(isGoalActive);
  const first = active.find(({ id }) => id === chosen) ?? active[0];

  return (
    <>
      <PageHead
        title="Milestones"
        about="Results to check on a day. The day itself completes nothing."
      >
        <GoalsTabs />
        {goals.length > 1 && (
          <select
            className="goal-filter"
            aria-label="Goal"
            value={chosen}
            onChange={(event) => setOnly(event.target.value)}
          >
            <option value="">All goals</option>
            {goals.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        )}
        {first && (
          <button
            type="button"
            className="btn"
            onClick={() =>
              setEdited(newMilestone(first.id, addDays(today, 30)))
            }
          >
            Add milestone
          </button>
        )}
      </PageHead>
      {shown.length === 0 && (
        <div className="card goals-empty">
          <Icon name="flag" />
          <p>
            {first
              ? 'No milestones yet. One or two a goal show in time whether it goes as planned.'
              : 'A milestone belongs to a goal. Add an active goal first.'}
          </p>
        </div>
      )}
      {ORDER.map((status) => {
        const items = shown.filter(
          ({ milestone }) => milestoneStatus(milestone, today) === status,
        );
        return (
          items.length > 0 && (
            <section
              key={status}
              className="card milestones"
              aria-label={STATUS[status]}
            >
              <h2>{STATUS[status]}</h2>
              <ul>
                {items.map((item) => (
                  <MilestoneItem
                    key={item.milestone.id}
                    {...item}
                    planner={planner}
                    today={today}
                    withGoal
                    onEdit={() =>
                      setEdited({ ...item.milestone, goal: item.goal.id })
                    }
                  />
                ))}
              </ul>
            </section>
          )
        );
      })}
      {!chosen && (
        <section className="card milestones" aria-label="Countdowns">
          <h2>Countdowns</h2>
          <p className="muted">
            Dates that Today counts the days to: a trip, an exam, a release.
          </p>
          <ul>
            {[...planner.countdowns]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((countdown) => (
                <li key={countdown.id} className="milestone">
                  <button
                    type="button"
                    className="countdown-row"
                    onClick={() => editCountdown(countdown)}
                  >
                    <b>{countdown.title}</b>
                    <span>
                      {[
                        fullDate(countdown.date),
                        countdown.pinned && 'pinned to Today',
                        countdown.done && 'completed',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
          <button
            type="button"
            className="add"
            onClick={() => newCountdown(today)}
          >
            <Icon name="plus" />
            Add a countdown
          </button>
        </section>
      )}
      <CountdownEditor />
      {edited && (
        <MilestoneEditor
          draft={edited}
          planner={planner}
          onClose={() => setEdited(null)}
        />
      )}
    </>
  );
}
