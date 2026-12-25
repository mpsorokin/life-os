import { useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
  type Location,
} from 'react-router';
import {
  changePlanner,
  changeWithUndo,
  currentPlanner,
  currentWorkout,
  draftsOf,
  findTask,
  nextTraining,
  removeWorkout,
  repeatWorkout,
  startWorkout,
  templateOfWorkout,
  usePlanner,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import {
  planDay,
  shortDate,
  uid,
  useFocusNext,
  useReveal,
  useToday,
} from '@/shared/lib/index.ts';
import { Icon, PageHead, showToast } from '@/shared/ui/index.ts';
import { GymTabs } from '@/widgets/section-tabs/index.ts';
import { WorkoutTemplateEditor } from '@/widgets/workout-template-editor/index.ts';
import DeleteWorkout from './DeleteWorkout.tsx';
import Drafts from './Drafts.tsx';
import Journal, { JOURNAL } from './Journal.tsx';
import StartButtons from './StartButtons.tsx';
import UpNext from './UpNext.tsx';
import WeekGoal from './WeekGoal.tsx';
import WorkoutCard from './WorkoutCard.tsx';
import WorkoutEditor from './WorkoutEditor.tsx';
import './gym.css';

interface Step {
  step: string;
}

// The open workout and the filters of the journal are in the address, so Back
// returns to the same list. Without ?workout=id the page shows the current one.
export default function GymPage() {
  const today = useToday();
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const { key, hash, state } = useLocation() as Location<Step | null>;
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const [editing, setEditing] = useState<Workout | null>(null);
  const [saving, setSaving] = useState<Workout | null>(null); // as a template
  const [deleting, setDeleting] = useState<Workout | null>(null);

  const asked = params.get('workout');
  const current = currentWorkout(planner, today);
  const open =
    asked === null ? current : planner.workouts.find((w) => w.id === asked);
  const drafts = draftsOf(planner);
  const others = drafts.filter((w) => w !== open);

  // A change of the filters is a step of its own for the router. It remembers the
  // one before it, so the focus stays in the filter.
  const step = state?.step ?? key;
  useReveal(asked ?? (hash === `#${JOURNAL}` ? JOURNAL : null), step);

  const filters = new URLSearchParams(params);
  filters.delete('workout');
  const kept = filters.toString();
  const linkTo = (id: string) => pathTo.workout(id) + (kept && `&${kept}`);
  const journal = `${PATHS.gym}${kept && `?${kept}`}#${JOURNAL}`;

  const filter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(patch))
      if (value) next.set(name, value);
      else next.delete(name);
    void setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true, // the field shows what the address says
      state: { step } satisfies Step,
    });
  };

  const begin = (start: (planner: Planner) => Planner) => {
    changePlanner(start);
    const [draft] = draftsOf(currentPlanner());
    if (draft) void navigate(linkTo(draft.id));
  };

  const next = nextTraining(planner, today);
  const starts = (
    <StartButtons
      isMain={!next || (next.day !== null && next.day !== today)}
      onStart={() => {
        const now = Date.now();
        begin((p) => startWorkout(p, uid(), planDay(now), now));
      }}
      onLog={() => begin((p) => startWorkout(p, uid(), today))}
    />
  );

  const remove = async (workout: Workout) => {
    // Out of its address first, or the page would say that it is not found.
    if (workout === open)
      await navigate(journal, { replace: true, flushSync: true });
    else focusNext('.gym-drafts .btn', '.gym-work > [tabindex]');
    changeWithUndo(
      (p) => removeWorkout(p, workout.id),
      `Workout of ${shortDate(workout.date)} ${workout.done ? 'deleted' : 'discarded'}`,
    );
  };

  // A finished one may have closed a task, so what becomes of it is said first.
  const linked = (workout: Workout) =>
    workout.done && workout.taskId
      ? findTask(planner, workout.taskId)
      : undefined;
  const linkedTask = deleting && linked(deleting);

  const upNext = (
    <UpNext
      planner={planner}
      today={today}
      onSkip={() => focusNext('.gym-next li button', '.gym-next')}
    />
  );
  const isStart = !open && asked === null;

  const list = others.length > 0 && (
    <Drafts
      drafts={others}
      isMain={open?.done !== false}
      linkTo={linkTo}
      onDelete={(workout) => void remove(workout)}
    />
  );

  return (
    <>
      <PageHead title="Gym">
        <GymTabs />
      </PageHead>
      <div className="gym-main" ref={root}>
        <div className="gym-work">
          {isStart && upNext}
          {/* What is unfinished stands above a past workout, below another draft */}
          {open?.done !== false && list}
          {asked !== null && open !== current && drafts.length === 0 && (
            <Link className="add" to={journal}>
              <Icon name="chevron-left" />
              Back to the journal
            </Link>
          )}
          {open ? (
            <WorkoutCard
              key={open.id}
              planner={planner}
              workout={open}
              today={today}
              starts={drafts.length === 0 && starts}
              onEdit={() => setEditing(open)}
              onSaveTemplate={() => setSaving(open)}
              onRepeat={
                drafts.length > 0
                  ? undefined
                  : () => {
                      const now = Date.now();
                      begin((p) =>
                        repeatWorkout(
                          p,
                          open.id,
                          uid(),
                          planDay(now),
                          now,
                          uid,
                        ),
                      );
                    }
              }
              onFinished={() =>
                void navigate(linkTo(open.id), { replace: true })
              }
              onDelete={() =>
                linked(open) ? setDeleting(open) : void remove(open)
              }
            />
          ) : asked === null ? (
            <section className="card gym-start">
              <h2>No workout today yet</h2>
              <p className="muted">
                It starts with the exercises of the last one, you only fill in
                the reps. The clock runs from Start now. A past workout gets its
                day and length by hand.
              </p>
              {starts}
            </section>
          ) : (
            <section
              id={asked}
              tabIndex={-1}
              className="card gym-start"
              aria-label="Workout not found"
            >
              <h2>Workout not found</h2>
              <p className="muted">
                It has been deleted, or the link is from another device.
              </p>
              <Link className="btn soft" to={journal}>
                Open the journal
              </Link>
            </section>
          )}
          {open?.done === false && list}
        </div>
        <div className="gym-side">
          {!isStart && upNext}
          <WeekGoal planner={planner} today={today} />
          <Journal
            planner={planner}
            today={today}
            openId={open?.id}
            params={params}
            linkTo={linkTo}
            onChange={filter}
          />
        </div>
      </div>
      {editing && (
        <WorkoutEditor
          planner={planner}
          workout={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && linkedTask && (
        <DeleteWorkout
          planner={planner}
          workout={deleting}
          task={linkedTask}
          onDelete={() => {
            setDeleting(null);
            void remove(deleting);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {saving && (
        <WorkoutTemplateEditor
          planner={planner}
          template={() => templateOfWorkout(saving, uid)}
          onSaved={(name) => showToast(`Template “${name}” saved`)}
          onClose={() => setSaving(null)}
        />
      )}
    </>
  );
}
