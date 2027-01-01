import { useState } from 'react';
import { Link } from 'react-router';
import {
  DEFAULT_CURRENCY,
  hoursLabel,
  lengthLabel,
  money,
  moneyTotal,
  nextColor,
  runningEntry,
  stageOf,
  sumMinutes,
  unbilledAmount,
  unbilledOf,
  usePlanner,
  type Project,
} from '@/entities/planner/index.ts';
import { profileStore } from '@/entities/account/index.ts';
import {
  runningName,
  startTracking,
  stopTracking,
} from '@/features/track-time/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, useStoredValue, useToday } from '@/shared/lib/index.ts';
import { color, EmptyCard, Icon, IconButton } from '@/shared/ui/index.ts';
import { PlannerHead, usePlannerLink } from '@/widgets/section-tabs/index.ts';
import NewInvoice from './NewInvoice.tsx';
import ProjectEditor, { type ProjectDraft } from './ProjectEditor.tsx';
import './projects.css';

const aboutOf = ({ archived, client, rate, currency }: Project) =>
  [archived && 'Archived', client, rate && `${money(rate, currency)} per hour`]
    .filter(Boolean)
    .join(', ') || 'No client';

export default function ProjectsView() {
  const link = usePlannerLink();
  const today = useToday();
  const planner = usePlanner(today);
  const running = runningName(planner);
  const entry = runningEntry(planner);
  // Started here: work on a task of the project is another entry.
  const runs = ({ id }: Project) =>
    entry?.project === id && !entry.task && !entry.note;
  const { currency } = useStoredValue(profileStore);
  const [billed, setBilled] = useState<Project | null>(null);
  const [edited, setEdited] = useState<ProjectDraft | null>(null);
  // Archived projects go last.
  const projects = [...planner.projects].sort(
    (a, b) => Number(a.archived) - Number(b.archived),
  );

  const active = projects.filter((p) => !p.archived);
  const ids = new Set(active.map((p) => p.id));
  const facts = (project: Project) => {
    const tasks = planner.tasks.filter((task) => task.project === project.id);
    const open = tasks.filter((task) => !task.done).length;
    const doing = tasks.filter((task) => stageOf(task) === 'doing').length;
    return [
      `${counted(open, 'task')} ahead`,
      doing > 0 && `${doing} in progress`,
    ]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <>
      <PlannerHead
        planner={planner}
        work
        title="Projects"
        about="Project tasks, time and invoices."
        action={
          <button
            type="button"
            className="btn"
            onClick={() =>
              setEdited({
                name: '',
                client: '',
                color: nextColor(planner.projects.length),
                rate: null,
                currency:
                  currency ??
                  planner.projects.at(-1)?.currency ??
                  DEFAULT_CURRENCY,
                archived: false,
              })
            }
          >
            New project
          </button>
        }
      />
      {projects.length === 0 && (
        <EmptyCard icon="briefcase">
          No projects yet. Add the first one to link tasks and time to it.
        </EmptyCard>
      )}
      {active.length > 0 && (
        <dl className="card overview-numbers">
          <div>
            <dt>Active projects</dt>
            <dd>{active.length}</dd>
          </div>
          <div>
            <dt>Tracked time</dt>
            <dd>
              {lengthLabel(
                sumMinutes(
                  planner.time.filter((t) => t.project && ids.has(t.project)),
                ),
              )}
            </dd>
          </div>
          <div>
            <dt>Not billed</dt>
            <dd>
              {moneyTotal(
                active
                  .filter((p) => p.rate !== null)
                  .map((p) => ({
                    amount: unbilledAmount(planner, p.id),
                    currency: p.currency,
                  })),
              ) || '–'}
            </dd>
          </div>
          <div>
            <dt>In progress</dt>
            <dd>
              {counted(
                planner.tasks.filter(
                  (t) =>
                    t.project && ids.has(t.project) && stageOf(t) === 'doing',
                ).length,
                'task',
              )}
            </dd>
          </div>
        </dl>
      )}
      <div className="projects">
        {projects.map((project) => {
          const spent = sumMinutes(
            planner.time.filter((entry) => entry.project === project.id),
          );
          const waiting = sumMinutes(unbilledOf(planner, project.id));
          return (
            <section
              key={project.id}
              className="card project tinted"
              aria-label={project.name}
              style={color(project.color)}
              data-archived={project.archived || undefined}
            >
              <div className="card-top">
                <span className="tile-symbol">
                  <Icon name="briefcase" />
                </span>
                <h2>{project.name}</h2>
                <IconButton
                  icon="pencil"
                  label={`Edit: ${project.name}`}
                  onClick={() => setEdited(project)}
                />
              </div>
              <p className="muted">{aboutOf(project)}</p>
              <dl>
                <div>
                  <dt>Tasks</dt>
                  <dd>{facts(project)}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{lengthLabel(spent)}</dd>
                </div>
                {project.rate !== null && (
                  <div>
                    <dt>Not billed</dt>
                    <dd>
                      {waiting > 0
                        ? `${hoursLabel(waiting)}, ${money(unbilledAmount(planner, project.id), project.currency)}`
                        : 'all billed'}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="project-actions">
                <Link
                  className="btn soft"
                  to={link(pathTo.project(project.id))}
                >
                  Board
                </Link>
                {!project.archived && (
                  <button
                    type="button"
                    className="btn soft"
                    aria-label={
                      runs(project)
                        ? `Stop the timer: ${project.name}`
                        : running === null
                          ? `Start the timer: ${project.name}`
                          : `Switch the timer: ${project.name}, “${running}” stops`
                    }
                    onClick={() => {
                      if (runs(project)) stopTracking();
                      else startTracking({ project: project.id, note: '' });
                    }}
                  >
                    <Icon name={runs(project) ? 'square' : 'play'} />
                    {runs(project)
                      ? 'Stop'
                      : running === null
                        ? 'Start'
                        : 'Switch timer'}
                  </button>
                )}
                {waiting > 0 && project.rate !== null && (
                  <button
                    type="button"
                    className="btn"
                    aria-label={`Create an invoice: ${project.name}`}
                    onClick={() => setBilled(project)}
                  >
                    Invoice
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {billed && (
        <NewInvoice
          planner={planner}
          project={billed}
          onClose={() => setBilled(null)}
        />
      )}
      {edited && (
        <ProjectEditor draft={edited} onClose={() => setEdited(null)} />
      )}
    </>
  );
}
