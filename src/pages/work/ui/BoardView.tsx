import { useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import {
  cardsOf,
  changePlanner,
  findProject,
  moveCard,
  STAGES,
  stageOf,
  usePlanner,
  type Stage,
  type Task,
} from '@/entities/planner/index.ts';
import { newTask } from '@/features/edit-task/index.ts';
import { toDay, useNow } from '@/shared/lib/index.ts';
import { DragGhost, Icon } from '@/shared/ui/index.ts';
import { useCardDrag } from '../model/useCardDrag.ts';
import { cardColor } from '../model/cardColor.ts';
import BoardCard from './BoardCard.tsx';
import WorkTabs from './WorkTabs.tsx';
import './board.css';

const NAMES: Record<Stage, string> = {
  todo: 'Сделать',
  doing: 'В работе',
  done: 'Готово',
};
const SHOWN_DONE = 8;

// The card is drawn anew in another column, so the focus has to follow it.
const focusCard = (id: string) =>
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"] button`)
      ?.focus(),
  );

export default function BoardView() {
  const today = toDay(useNow());
  const planner = usePlanner(today);
  const [params, setParams] = useSearchParams();
  const project = findProject(planner, params.get('project'));
  const [allDone, setAllDone] = useState(false);
  const { dragged, grab } = useCardDrag();

  const columns = STAGES.map((stage) => ({
    stage,
    cards: cardsOf(planner, stage, project?.id),
  }));

  const moveByKey = (event: KeyboardEvent, task: Task) => {
    const stage = stageOf(task);
    const column = STAGES.indexOf(stage);
    const cards = columns[column]?.cards ?? [];
    const at = cards.findIndex((card) => card.id === task.id);
    const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (side) {
      const next = STAGES[column + side];
      if (!next) return;
      changePlanner((p) =>
        moveCard(
          p,
          task.id,
          next,
          columns[column + side]?.cards[0]?.id ?? null,
        ),
      );
    } else if (stage !== 'done' && event.key === 'ArrowUp' && at > 0) {
      const before = cards[at - 1]?.id ?? null;
      changePlanner((p) => moveCard(p, task.id, stage, before));
    } else if (
      stage !== 'done' &&
      event.key === 'ArrowDown' &&
      at < cards.length - 1
    ) {
      const before = cards[at + 2]?.id ?? null;
      changePlanner((p) => moveCard(p, task.id, stage, before));
    } else return;
    event.preventDefault();
    focusCard(task.id);
  };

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
          <WorkTabs />
          {planner.projects.length > 0 && (
            <select
              className="work-select"
              aria-label="Проект"
              value={project?.id ?? ''}
              onChange={({ target: { value } }) =>
                void setParams(value ? { project: value } : {}, {
                  replace: true,
                })
              }
            >
              <option value="">Все дела</option>
              {planner.projects.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div className="board" data-drag-scroll>
        {columns.map(({ stage, cards }) => {
          const spot = dragged?.spot?.stage === stage ? dragged.spot : null;
          const shown =
            stage === 'done' && !allDone ? cards.slice(0, SHOWN_DONE) : cards;
          return (
            <section
              key={stage}
              className="board-column"
              aria-label={NAMES[stage]}
              data-stage={stage}
              data-over={spot ? '' : undefined}
            >
              <div className="card-top">
                <h2>{NAMES[stage]}</h2>
                <span>{cards.length}</span>
              </div>
              <ul>
                {shown.map((task) => (
                  <BoardCard
                    key={task.id}
                    planner={planner}
                    task={task}
                    today={today}
                    column={NAMES[stage]}
                    moving={dragged?.task.id === task.id}
                    landing={spot?.before === task.id}
                    onGrab={(event) => grab(event, task)}
                    onKeyDown={(event) => moveByKey(event, task)}
                  />
                ))}
                {spot && !spot.before && stage !== 'done' && (
                  <li className="board-line" aria-hidden="true" />
                )}
              </ul>
              {stage === 'done'
                ? cards.length > SHOWN_DONE && (
                    <button
                      type="button"
                      className="add"
                      onClick={() => setAllDone(!allDone)}
                    >
                      {allDone
                        ? 'Свернуть'
                        : `Показать ещё ${cards.length - SHOWN_DONE}`}
                    </button>
                  )
                : !dragged && (
                    <button
                      type="button"
                      className="add"
                      aria-label={`Добавить в «${NAMES[stage]}»`}
                      onClick={() =>
                        newTask(null, {
                          project: project?.id,
                          doing: stage === 'doing',
                        })
                      }
                    >
                      <Icon name="plus" />
                      Добавить
                    </button>
                  )}
            </section>
          );
        })}
      </div>
      {dragged && (
        <DragGhost
          x={dragged.x}
          y={dragged.y}
          tint={cardColor(planner, dragged.task)}
          title={dragged.task.title}
          hint={dragged.spot ? NAMES[dragged.spot.stage] : 'сюда нельзя'}
        />
      )}
    </>
  );
}
