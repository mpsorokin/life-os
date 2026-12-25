import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  DEFAULT_CURRENCY,
  hoursOf,
  lengthLabel,
  money,
  nextColor,
  stageOf,
  sumMinutes,
  unbilledAmount,
  unbilledOf,
  usePlanner,
  type Project,
} from '@/entities/planner/index.ts';
import { profileStore } from '@/entities/account/index.ts';
import { startTracking } from '@/features/track-time/index.ts';
import { counted, toDay, useNow, useStoredValue } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { addInvoice } from '../model/addInvoice.ts';
import ProjectEditor, { type ProjectDraft } from './ProjectEditor.tsx';
import WorkTabs from './WorkTabs.tsx';
import './projects.css';

export default function ProjectsView() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const { currency } = useStoredValue(profileStore);
  const navigate = useNavigate();
  const [edited, setEdited] = useState<ProjectDraft | null>(null);
  // Archived projects go last.
  const projects = [...planner.projects].sort(
    (a, b) => Number(a.archived) - Number(b.archived),
  );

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
      <div className="page-head">
        <div>
          <h1>Projects</h1>
          <p className="muted">
            Tasks, time and invoices of one order or of your own idea.
          </p>
        </div>
        <div className="head-actions">
          <WorkTabs />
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
        </div>
      </div>
      {projects.length === 0 && (
        <p className="card work-empty">
          <Icon name="briefcase" />
          No projects yet. Add the first one to link tasks and time to it.
        </p>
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
                <h2>{project.name}</h2>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Edit: ${project.name}`}
                  onClick={() => setEdited(project)}
                >
                  <Icon name="pencil" />
                </button>
              </div>
              <p className="muted">
                {[
                  project.archived && 'Archived',
                  project.client,
                  project.rate &&
                    `${money(project.rate, project.currency)} per hour`,
                ]
                  .filter(Boolean)
                  .join(', ') || 'No client'}
              </p>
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
                        ? `${hoursOf(waiting).toLocaleString('en')} h, ${money(unbilledAmount(planner, project.id), project.currency)}`
                        : 'all billed'}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="project-actions">
                <Link className="btn soft" to={`/work?project=${project.id}`}>
                  Board
                </Link>
                {!project.archived && (
                  <button
                    type="button"
                    className="btn soft"
                    aria-label={`Start the timer: ${project.name}`}
                    onClick={() =>
                      startTracking({ project: project.id, note: '' })
                    }
                  >
                    <Icon name="play" />
                    Start
                  </button>
                )}
                {waiting > 0 && project.rate !== null && (
                  <button
                    type="button"
                    className="btn"
                    aria-label={`Create an invoice: ${project.name}`}
                    onClick={() =>
                      void navigate(
                        `/work/invoices/${addInvoice(today, project.id)}`,
                      )
                    }
                  >
                    Invoice
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {edited && (
        <ProjectEditor draft={edited} onClose={() => setEdited(null)} />
      )}
    </>
  );
}
