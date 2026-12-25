import {
  changePlanner,
  chooseFor,
  DIRECTIONS,
  findProject,
  lengthLabel,
  repeatTwin,
  targetsFor,
  TaskMarks,
  type ReviewRow,
  type Task,
} from '@/entities/planner/index.ts';
import { editTask, MoveButton, whenLabel } from '@/features/edit-task/index.ts';
import { longDate, shortDate } from '@/shared/lib/index.ts';
import { color } from '@/shared/ui/index.ts';
import { TARGETS } from '../model/labels.ts';
import type { StepProps } from './props.ts';

interface Props extends StepProps {
  row: ReviewRow;
  isPicked: boolean;
  onPick: (on: boolean) => void;
}

const newsOf = (task: Task | undefined) =>
  !task
    ? 'Deleted after the review began.'
    : task.done
      ? 'Done after the review began.'
      : `Moved after the review began: ${whenLabel(task)}.`;

// A task of the week and what to do with it
export default function SortRow(props: Props) {
  const { planner, after, review, next, today, now, row } = props;
  const { was, task, choice, problem } = row;
  const { id, title } = was;
  const targets = targetsFor(planner, task);
  const twin = repeatTwin(planner, after, id);
  const choose = (value: string, date?: string) =>
    changePlanner((p) =>
      chooseFor(
        p,
        review.id,
        [id],
        targets.find((target) => target === value) ?? null,
        date,
      ),
    );
  // A choice that no longer holds is not shown as made.
  const value = problem === 'changed' ? '' : (choice?.to ?? '');

  return (
    <li
      className="review-row tinted"
      style={color(DIRECTIONS[task?.dir ?? 'life'].color)}
      data-problem={problem ?? undefined}
    >
      <label className="review-pick">
        <input
          type="checkbox"
          aria-label={`Choose: ${title}`}
          disabled={targets.length === 1}
          checked={props.isPicked}
          onChange={(event) => props.onPick(event.target.checked)}
        />
      </label>
      <button
        type="button"
        className="task-title"
        disabled={!task}
        onClick={() => task && editTask(task)}
      >
        <b>{task?.title ?? title}</b>
        <span>
          <i className="dot" />
          {[
            was.date ? shortDate(was.date) : 'for the week',
            task &&
              (findProject(planner, task.project)?.name ??
                DIRECTIONS[task.dir].name),
            task &&
              (task.minutes ? lengthLabel(task.minutes) : 'not estimated'),
          ]
            .filter(Boolean)
            .join(', ')}
          {task && <TaskMarks planner={planner} task={task} now={now} />}
        </span>
      </button>
      <div className="review-choice">
        <select
          className="field"
          aria-label={`What to do: ${title}`}
          value={value}
          onChange={(event) => choose(event.target.value, next)}
        >
          <option value="">Not decided</option>
          {targets.map((target) => (
            <option key={target} value={target}>
              {TARGETS[target]}
            </option>
          ))}
        </select>
        {value === 'day' && (
          <input
            type="date"
            aria-label={`Day: ${title}`}
            min={today}
            value={choice?.date ?? ''}
            onChange={(event) => choose('day', event.target.value)}
          />
        )}
        {/* Moves at once, so a choice made before has nothing to do. */}
        {task && (
          <MoveButton
            task={task}
            also={(p) => chooseFor(p, review.id, [id], null)}
          />
        )}
      </div>
      {(row.changed || problem || twin) && (
        <div className="review-news">
          {row.changed && <p>{newsOf(task)}</p>}
          {problem === 'changed' && <p role="alert">Choose again.</p>}
          {problem === 'day' && <p role="alert">Choose a day from today on.</p>}
          {twin && (
            <p>
              The same task already comes{' '}
              {twin.date ? `on ${longDate(twin.date)}` : 'that week'}, so there
              will be two.{' '}
              <button
                type="button"
                aria-label={`Skip this repeat: ${title}`}
                onClick={() => choose('skip')}
              >
                Skip this one
              </button>
            </p>
          )}
        </div>
      )}
    </li>
  );
}
