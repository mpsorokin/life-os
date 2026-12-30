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
import { planDay, useNow } from '@/shared/lib/index.ts';
import {
  color,
  Dialog,
  DragGhost,
  Icon,
  IconButton,
} from '@/shared/ui/index.ts';
import { PlannerHead } from '@/widgets/section-tabs/index.ts';
import { cardColor } from '../model/cardColor.ts';
import { useCardDrag, type DraggedCard } from '../model/useCardDrag.ts';
import BoardLane from './BoardLane.tsx';
import ColumnsEditor from './ColumnsEditor.tsx';
import './board.css';

const ALL = 'all';
const LANES = 'lanes';
const HELP =
  'Drag a card to another column, or press the three dots on it and choose one. On the keyboard: arrows.';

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

const hintFor = (planner: Planner, { place: spot }: DraggedCard) => {
  if (!spot) return 'not here';
  const column = columnsOf(planner, spot.lane).find(
    ({ id }) => id === spot.column,
  );
  return [
    spot.lane === undefined
      ? null
      : (findProject(planner, spot.lane)?.name ?? 'No project'),
    column?.name,
  ]
    .filter(Boolean)
    .join(': ');
};

export default function BoardView() {
  const now = useNow();
  const today = planDay(now);
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const project = findProject(planner, params.get('project'));
  const byLanes = !project && params.has(LANES);
  const [edited, setEdited] = useState<Project | null>(null);
  const [isHelp, setHelp] = useState(false);
  const { dragged, grab } = useCardDrag(today);

  const show = (value: string) => {
    const next = new URLSearchParams(params);
    next.delete(LANES);
    next.delete('project');
    if (value === LANES) next.set(LANES, '');
    else if (value !== ALL) next.set('project', value);
    void setParams(next, { replace: true, preventScrollReset: true });
  };
  const editColumns = (of: Project) => (
    <button
      type="button"
      className="add"
      aria-label={`Edit columns: ${of.name}`}
      onClick={() => setEdited(of)}
    >
      <Icon name="pencil" />
      Columns
    </button>
  );
  const shared = { planner, now, dragged, onGrab: grab };

  return (
    <>
      <PlannerHead
        planner={planner}
        work
        title={project ? project.name : 'Board'}
        about={planner.projects.length === 0 ? 'All tasks together' : undefined}
        action={
          <IconButton
            icon="info"
            label="How to move cards"
            title="How to move cards"
            aria-haspopup="dialog"
            onClick={(event) => {
              event.currentTarget.focus(); // Safari does not
              setHelp(true);
            }}
          />
        }
      >
        {planner.projects.length > 0 && (
          <>
            <select
              className="work-select"
              aria-label="Project"
              value={project?.id ?? (byLanes ? LANES : ALL)}
              onChange={(event) => show(event.target.value)}
            >
              <option value={ALL}>All tasks together</option>
              <option value={LANES}>Lanes by project</option>
              {planner.projects.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            {project && editColumns(project)}
          </>
        )}
      </PlannerHead>
      {/* Every card is described by it. */}
      <p id="board-help" hidden>
        {HELP}
      </p>
      {byLanes ? (
        lanesOf(planner, today).map((lane) => {
          const name = lane?.name ?? 'No project';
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
      {isHelp && (
        <Dialog title="Moving cards" onClose={() => setHelp(false)}>
          <p>{HELP}</p>
        </Dialog>
      )}
      {edited && (
        <ColumnsEditor project={edited} onClose={() => setEdited(null)} />
      )}
    </>
  );
}
