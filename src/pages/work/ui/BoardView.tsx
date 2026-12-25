import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  boardOf,
  columnsOf,
  findProject,
  usePlanner,
  type Lane,
  type Planner,
  type Project,
} from '@/entities/planner/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { color, DragGhost, Icon } from '@/shared/ui/index.ts';
import { cardColor } from '../model/cardColor.ts';
import { useCardDrag, type DraggedCard } from '../model/useCardDrag.ts';
import BoardLane from './BoardLane.tsx';
import ColumnsEditor from './ColumnsEditor.tsx';
import WorkTabs from './WorkTabs.tsx';
import './board.css';

const ALL = 'all';
const LANES = 'lanes';

// A lane for each project. Archived projects and tasks without a project get
// one only while they have something open.
function lanesOf(planner: Planner, today: string): (Project | null)[] {
  const isOpen = (lane: Lane) =>
    boardOf(planner, today, lane).some(
      ({ stage, cards }) => stage !== 'done' && cards.length > 0,
    );
  return [
    ...planner.projects.filter((p) => !p.archived || isOpen(p.id)),
    ...(isOpen(null) ? [null] : []),
  ];
}

const hintFor = (planner: Planner, { spot }: DraggedCard) => {
  if (!spot) return 'сюда нельзя';
  const column = columnsOf(planner, spot.lane).find(
    ({ id }) => id === spot.column,
  );
  return [
    spot.lane === undefined
      ? null
      : (findProject(planner, spot.lane)?.name ?? 'Без проекта'),
    column?.name,
  ]
    .filter(Boolean)
    .join(': ');
};

export default function BoardView() {
  const now = useNow();
  const today = toDay(now);
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const project = findProject(planner, params.get('project'));
  const byLanes = !project && params.has(LANES);
  const [edited, setEdited] = useState<Project | null>(null);
  const { dragged, grab } = useCardDrag(today);

  const show = (value: string) =>
    void setParams(
      value === ALL
        ? {}
        : value === LANES
          ? { [LANES]: '' }
          : { project: value },
      { replace: true },
    );
  const editColumns = (of: Project, label = 'Колонки') => (
    <button
      type="button"
      className="add"
      aria-label={`Настроить колонки: ${of.name}`}
      onClick={() => setEdited(of)}
    >
      <Icon name="pencil" />
      {label}
    </button>
  );
  const shared = { planner, now, dragged, onGrab: grab };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{project ? project.name : 'Доска'}</h1>
          <p className="muted" id="board-help">
            Тяните карточку между колонками. С клавиатуры: стрелки.
          </p>
        </div>
        <div className="head-actions">
          {project && editColumns(project)}
          <WorkTabs />
          {planner.projects.length > 0 && (
            <select
              className="work-select"
              aria-label="Проект"
              value={project?.id ?? (byLanes ? LANES : ALL)}
              onChange={(event) => show(event.target.value)}
            >
              <option value={ALL}>Все дела вместе</option>
              <option value={LANES}>Дорожки по проектам</option>
              {planner.projects.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {byLanes ? (
        lanesOf(planner, today).map((lane) => {
          const name = lane?.name ?? 'Без проекта';
          return (
            <div key={lane?.id ?? ''} className="board-lane">
              <div
                className="board-lane-head tinted"
                style={color(lane?.color ?? 'var(--ring)')}
              >
                <i className="dot" />
                <h2>{name}</h2>
                {lane && editColumns(lane)}
              </div>
              <BoardLane {...shared} lane={lane?.id ?? null} name={name} />
            </div>
          );
        })
      ) : (
        <BoardLane key={project?.id} {...shared} lane={project?.id} />
      )}
      {dragged && (
        <DragGhost
          x={dragged.x}
          y={dragged.y}
          tint={cardColor(planner, dragged.task)}
          title={dragged.task.title}
          hint={hintFor(planner, dragged)}
        />
      )}
      {edited && (
        <ColumnsEditor project={edited} onClose={() => setEdited(null)} />
      )}
    </>
  );
}
