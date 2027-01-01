import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import {
  byTime,
  CourseStepText,
  findProject,
  goalEntries,
  goalTasksInWeek,
  isCourse,
  isGoalActive,
  lengthLabel,
  nextPart,
  planOfPart,
  sumMinutes,
  usePlanner,
  type Goal,
  type Planner,
} from '@/entities/planner/index.ts';
import { PlanButtons, TaskItem } from '@/features/edit-task/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  addDays,
  mondayOf,
  useNow,
  useReveal,
  useToday,
} from '@/shared/lib/index.ts';
import { color, EmptyCard, Icon, PageHead } from '@/shared/ui/index.ts';
import { GoalsNavigation } from '@/widgets/section-tabs/index.ts';
import GoalEditor from './GoalEditor.tsx';
import GoalHead from './GoalHead.tsx';
import GoalHistory from './GoalHistory.tsx';
import GoalRecords from './GoalRecords.tsx';
import GoalSkills from './GoalSkills.tsx';
import GoalSteps from './GoalSteps.tsx';
import { newMilestone, type MilestoneDraft } from '../model/milestoneDraft.ts';
import MilestoneEditor from './MilestoneEditor.tsx';
import MilestoneItem from './MilestoneItem.tsx';

interface SectionProps {
  goal: Goal;
  planner: Planner;
  today: string;
}

function NextStep({ goal, planner, today }: SectionProps) {
  const next = isGoalActive(goal) ? nextPart(planner, goal) : null;
  if (!next) return null;
  return (
    <section className="card goal-now landscape" aria-label="Next step">
      {isCourse(goal.id) && next.link.kind === 'skill' ? (
        <div className="card-top">
          <h2>Next step</h2>
          <CourseStepText
            step={next.link.step}
            skill={next.link.owner}
            name={next.text}
          />
        </div>
      ) : (
        <h2>Next step</h2>
      )}
      <p>
        <b>{next.text}</b>
        {next.of && <span>{next.of}</span>}
      </p>
      {next.waits.length > 0 ? (
        <p className="box goal-lock">
          <Icon name="lock" />
          Not yet. To be learned first: {next.waits.join(', ')}
        </p>
      ) : (
        <PlanButtons planner={planner} item={planOfPart(next)} today={today} />
      )}
    </section>
  );
}

function WeekTasks({ goal, planner, today }: SectionProps) {
  const now = useNow();
  const tasks = goalTasksInWeek(planner, goal, today).sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
      byTime(a, b),
  );
  if (tasks.length === 0) return null;
  return (
    <section className="card" aria-label="Tasks this week">
      <h2>Tasks this week</h2>
      <ul>
        {tasks.map((task) => (
          <TaskItem key={task.id} planner={planner} task={task} now={now} />
        ))}
      </ul>
    </section>
  );
}

function TimeInvested({ goal, planner, today }: SectionProps) {
  const entries = goalEntries(planner, goal);
  const total = sumMinutes(entries);
  if (total === 0) return null;
  const monday = mondayOf(today);
  const week = sumMinutes(
    entries.filter(({ date }) => date >= monday && date < addDays(monday, 7)),
  );
  return (
    <section className="card goal-time" aria-label="Time invested">
      <h2>Time invested</h2>
      <p>
        <b>{lengthLabel(total)}</b>
        <span>this week {lengthLabel(week)}</span>
      </p>
      <p className="muted">
        Tracked on the tasks of the goal and its projects, each entry once.
      </p>
    </section>
  );
}

function Projects({ goal, planner }: SectionProps) {
  const projects = (goal.projects ?? []).flatMap(
    (id) => findProject(planner, id) ?? [],
  );
  if (projects.length === 0) return null;
  return (
    <section className="card" aria-label="Related projects">
      <h2>Related projects</h2>
      <ul className="goal-rows">
        {projects.map(({ id, name, client }) => (
          <li key={id}>
            <Link to={pathTo.project(id)}>{name}</Link>
            {client && <span>{client}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function GoalPage({ id }: { id: string }) {
  const today = useToday();
  const planner = usePlanner(today);
  const [editing, setEditing] = useState(false);
  const [milestone, setMilestone] = useState<MilestoneDraft | null>(null);
  useReveal(useSearchParams()[0].get('show'), useLocation().key);
  const goal = planner.goals.find((other) => other.id === id);
  if (!goal)
    return (
      <>
        <PageHead title="No such goal" />
        <EmptyCard icon="target">
          It was deleted, or the link is wrong.{' '}
          <Link to={PATHS.goals}>Go to all goals</Link>
        </EmptyCard>
      </>
    );

  const milestones = [...(goal.milestones ?? [])].sort(
    (a, b) =>
      Number(Boolean(a.completed)) - Number(Boolean(b.completed)) ||
      a.date.localeCompare(b.date),
  );
  const props = { goal, planner, today };
  const course = isCourse(goal.id);
  return (
    <div className="goal-page tinted" style={color(goal.color)}>
      <GoalsNavigation />
      <GoalHead {...props} onEdit={() => setEditing(true)} />
      <div>
        {course ? <NextStep {...props} /> : <GoalSteps {...props} />}
        <GoalSkills {...props} />
      </div>
      <div>
        {course ? <GoalSteps {...props} /> : <NextStep {...props} />}
        <GoalRecords goal={goal} today={today} />
        <section className="card milestones" aria-label="Milestones">
          <h2>Milestones</h2>
          <ul>
            {milestones.map((item) => (
              <MilestoneItem
                key={item.id}
                {...props}
                milestone={item}
                onEdit={() => setMilestone({ ...item, goal: goal.id })}
              />
            ))}
          </ul>
          {!goal.completed && (
            <button
              type="button"
              className="add"
              onClick={() =>
                setMilestone(newMilestone(goal.id, addDays(today, 30)))
              }
            >
              <Icon name="plus" />
              Add milestone
            </button>
          )}
        </section>
        <WeekTasks {...props} />
        <TimeInvested {...props} />
        <GoalHistory goal={goal} planner={planner} />
        <Projects {...props} />
      </div>
      {editing && <GoalEditor draft={goal} onClose={() => setEditing(false)} />}
      {milestone && (
        <MilestoneEditor
          draft={milestone}
          planner={planner}
          onClose={() => setMilestone(null)}
        />
      )}
    </div>
  );
}
