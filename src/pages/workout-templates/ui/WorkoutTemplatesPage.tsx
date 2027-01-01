import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  changePlanner,
  currentPlanner,
  draftsOf,
  pastWorkouts,
  startFromTemplate,
  templateDays,
  templateOfWorkout,
  usePlanner,
  workoutTitle,
  type Draft,
  type WorkoutTemplate,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import {
  counted,
  planDay,
  shortDate,
  uid,
  useToday,
} from '@/shared/lib/index.ts';
import { Fold, showToast } from '@/shared/ui/index.ts';
import { GymTabs, LifestyleHead } from '@/widgets/section-tabs/index.ts';
import { WorkoutTemplateEditor } from '@/widgets/workout-template-editor/index.ts';
import ReadyPrograms from './ReadyPrograms.tsx';
import TemplateCard from './TemplateCard.tsx';
import './workoutTemplates.css';

const RECENT = 3;
const EMPTY: Draft<WorkoutTemplate> = { name: '', items: [] };

// Starts a workout and says where it is. One unfinished at a time: if another tab has
// started one meanwhile, it is that one.
function startNow(id: string): string | null {
  const now = Date.now();
  changePlanner((p) => startFromTemplate(p, id, uid(), planDay(now), now, uid));
  const [started] = draftsOf(currentPlanner());
  return started ? pathTo.workout(started.id) : null;
}

// The programs to train by. A quick start needs none of them.
export default function WorkoutTemplatesPage() {
  const today = useToday();
  const planner = usePlanner(today);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Draft<WorkoutTemplate> | null>(null);

  const days = templateDays(planner);
  const dayOf = ({ id }: WorkoutTemplate) => days.get(id) ?? '';
  const active = planner.workoutTemplates
    .filter(({ archived }) => !archived)
    .sort(
      (a, b) =>
        dayOf(b).localeCompare(dayOf(a)) || a.name.localeCompare(b.name),
    );
  const recent = active.filter(dayOf).slice(0, RECENT);
  const others = active.slice(recent.length);
  const archived = planner.workoutTemplates.filter((t) => t.archived);
  const [draft] = draftsOf(planner);
  const [last] = pastWorkouts(planner);

  const start = (id: string) => {
    const path = startNow(id);
    if (path) void navigate(path);
  };

  const plan = ({ id, name }: WorkoutTemplate) =>
    newTask(today, {
      title: name,
      dir: 'gym',
      training: { template: id },
      onSaved: () => showToast(`“${name}” is in the plan`),
    });

  const create = (
    <button type="button" className="btn" onClick={() => setEditing(EMPTY)}>
      New template
    </button>
  );
  const cards = (templates: WorkoutTemplate[]) => (
    <ul className="tile-grid">
      {templates.map((template) => (
        <TemplateCard
          key={template.id}
          planner={planner}
          template={template}
          last={days.get(template.id)}
          onStart={draft ? undefined : () => start(template.id)}
          onPlan={() => plan(template)}
          onEdit={() => setEditing(template)}
        />
      ))}
    </ul>
  );

  return (
    <>
      <LifestyleHead gym title="Templates" action={active.length > 0 && create}>
        <GymTabs />
      </LifestyleHead>
      {draft && (
        <section className="card program-draft" aria-label="Unfinished workout">
          <p>
            <b>
              {workoutTitle(draft)}, {shortDate(draft.date)}
            </b>{' '}
            is not finished yet. Finish or discard it to start another one.
          </p>
          <Link className="btn" to={pathTo.workout(draft.id)}>
            Resume
          </Link>
        </section>
      )}
      {active.length === 0 && (
        <section className="card program-none" aria-label="No templates">
          <h2>No templates yet</h2>
          <p className="muted">
            A template keeps the exercises of a workout, their order and what to
            aim at in each set. You can also start without one.
          </p>
          <div className="form-actions">
            {create}
            {last && (
              <button
                type="button"
                className="btn soft"
                onClick={() => setEditing(templateOfWorkout(last, uid))}
              >
                Save the last workout
              </button>
            )}
          </div>
        </section>
      )}
      {recent.length > 0 && (
        <section aria-label="Last used">
          <h2 className="programs-head">Last used</h2>
          {cards(recent)}
        </section>
      )}
      {others.length > 0 && (
        <section aria-label="Other templates">
          {recent.length > 0 && (
            <h2 className="programs-head">Other templates</h2>
          )}
          {cards(others)}
        </section>
      )}
      {archived.length > 0 && (
        <Fold
          title={`Archive, ${counted(archived.length, 'template')}`}
          className="tile-archive"
        >
          {() => cards(archived)}
        </Fold>
      )}
      <ReadyPrograms planner={planner} />
      {editing && (
        <WorkoutTemplateEditor
          planner={planner}
          template={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
