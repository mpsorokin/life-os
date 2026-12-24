import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  COLORS,
  hoursOf,
  lengthLabel,
  money,
  stageOf,
  sumMinutes,
  unbilledAmount,
  unbilledOf,
  usePlanner,
  type Project,
} from '@/entities/planner/index.ts';
import { startTracking } from '@/features/track-time/index.ts';
import { plural, toDay, useNow } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { addInvoice } from '../model/addInvoice.ts';
import ProjectEditor, { type ProjectDraft } from './ProjectEditor.tsx';
import WorkTabs from './WorkTabs.tsx';
import './projects.css';

export default function ProjectsView() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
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
      `${open} ${plural(open, 'дело', 'дела', 'дел')} впереди`,
      doing > 0 && `${doing} в работе`,
    ]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Проекты</h1>
          <p className="muted">
            Дела, время и счета одного заказа или своей затеи.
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
                color:
                  COLORS[planner.projects.length % COLORS.length]?.[1] ??
                  '#6b45b8',
                rate: null,
                currency: planner.projects.at(-1)?.currency ?? 'RUB',
                archived: false,
              })
            }
          >
            Новый проект
          </button>
        </div>
      </div>
      {projects.length === 0 && (
        <p className="card work-empty">
          <Icon name="briefcase" />
          Проектов пока нет. Добавьте первый, и к нему можно будет привязать
          дела и время.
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
                  aria-label={`Изменить: ${project.name}`}
                  onClick={() => setEdited(project)}
                >
                  <Icon name="pencil" />
                </button>
              </div>
              <p className="muted">
                {[
                  project.archived && 'В архиве',
                  project.client,
                  project.rate &&
                    `${money(project.rate, project.currency)} в час`,
                ]
                  .filter(Boolean)
                  .join(', ') || 'Без заказчика'}
              </p>
              <dl>
                <div>
                  <dt>Дела</dt>
                  <dd>{facts(project)}</dd>
                </div>
                <div>
                  <dt>Время</dt>
                  <dd>{lengthLabel(spent)}</dd>
                </div>
                {project.rate !== null && (
                  <div>
                    <dt>Не в счетах</dt>
                    <dd>
                      {waiting > 0
                        ? `${hoursOf(waiting).toLocaleString('ru-RU')} ч, ${money(unbilledAmount(planner, project.id), project.currency)}`
                        : 'всё выставлено'}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="project-actions">
                <Link className="btn soft" to={`/work?project=${project.id}`}>
                  Доска
                </Link>
                {!project.archived && (
                  <button
                    type="button"
                    className="btn soft"
                    aria-label={`Засечь время: ${project.name}`}
                    onClick={() =>
                      startTracking({ project: project.id, note: '' })
                    }
                  >
                    <Icon name="play" />
                    Засечь
                  </button>
                )}
                {waiting > 0 && project.rate !== null && (
                  <button
                    type="button"
                    className="btn"
                    aria-label={`Выставить счёт: ${project.name}`}
                    onClick={() =>
                      void navigate(
                        `/work/invoices/${addInvoice(today, project.id)}`,
                      )
                    }
                  >
                    Счёт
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
