import { useRef, useState } from 'react';
import {
  loadLabel,
  parseLoad,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  copyLastTime,
  DIRECTIONS,
  doneSets,
  emptySet,
  fillFromLast,
  goalFor,
  groupOf,
  heavierLoads,
  isItemDone,
  linkItems,
  previousOf,
  unlinkItems,
  withLoads,
  type Planner,
  type Workout,
  type WorkoutItem,
  type WorkoutSet,
} from '@/entities/planner/index.ts';
import { setsLabel } from '@/features/pick-exercise/index.ts';
import { uid, useFocusNext } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import type { ChangeItems } from './Exercises.tsx';
import SetRow from './SetRow.tsx';

// The smallest step that most gyms have plates for
const STEP: Record<WeightUnit, string> = { kg: '2.5', lb: '5' };

interface Props {
  planner: Planner;
  workout: Workout;
  item: WorkoutItem;
  units: WeightUnit;
  canLink: boolean;
  onChange?: ChangeItems;
  onMark?: (set: string, completed: boolean) => void;
  onRemove: () => void;
}

// One exercise: its name, last time and the sets, then what can be done with it. While
// the workout goes on it folds once all its sets are done.
export default function ExerciseBlock(props: Props) {
  const { planner, workout, item, units, onChange, onMark } = props;
  const { items } = workout;
  const root = useRef<HTMLLIElement>(null);
  const focusNext = useFocusNext(root);
  const previous = previousOf(planner, workout, item.exerciseId);
  const goal = goalFor(planner, item.exerciseId);

  const group = groupOf(items, item);
  const partners = group.filter((other) => other !== item);
  const free = items.filter(
    (other) => other !== item && other.groupId === undefined,
  );
  const [isLinking, setIsLinking] = useState(false);

  // Only into a workout that is not finished, and while a set is still empty
  const last = doneSets(previous);
  const canCopy =
    props.canLink &&
    last.length > 0 &&
    (item.sets.length === 0 ||
      item.sets.some(
        ({ reps, loadKg, completed }, i) =>
          i < last.length && !completed && reps === null && loadKg === null,
      ));

  // The targets were reached last time, so a little more may be right.
  const heavier =
    props.canLink &&
    item.sets.some(({ loadKg, completed }) => loadKg === null && !completed)
      ? heavierLoads(item.sets, previous, parseLoad(STEP[units], units) ?? 0)
      : null;
  const [load = 0] = heavier ?? [];
  const isOneLoad = heavier?.every((other) => other === load);

  const isDone = isItemDone(item);
  const canFold = onMark !== undefined && isDone;
  const [isOpen, setIsOpen] = useState(!canFold);
  const isFolded = canFold && !isOpen;

  const about = [
    !previous && 'First time',
    previous && !onChange && `Last time ${setsLabel(previous, units)}`,
    heavier && 'Every target was reached last time',
    goal && `Skill goal: ${goal}`,
    partners.length > 0 &&
      `Superset with ${partners.map(({ exercise }) => exercise).join(', ')}`,
  ]
    .filter(Boolean)
    .join('. ');

  const changeSets = (
    next: (sets: WorkoutSet[]) => WorkoutSet[],
    done?: string, // with it the change can be taken back
  ) =>
    onChange?.(
      (all) =>
        all.map((other) =>
          other.id === item.id ? { ...other, sets: next(other.sets) } : other,
        ),
      done,
    );

  const mark = (set: string, completed: boolean) => {
    const isLast = item.sets.every(
      (other) => other.completed || other.id === set,
    );
    if (onMark && completed && isLast) {
      focusNext('.exercise-fold');
      setIsOpen(false);
    }
    onMark?.(set, completed);
  };

  return (
    <li
      ref={root}
      data-item={item.id}
      data-group={partners.length > 0 || undefined}
    >
      <div className="exercise-top">
        <div>
          <b>{item.exercise}</b>
          <span>{about}</span>
        </div>
        {(!onChange || isFolded) && <p>{setsLabel(item, units, ' / ')}</p>}
        {canFold && (
          <button
            type="button"
            className="icon-button exercise-fold"
            aria-expanded={isOpen}
            aria-label={`Sets: ${item.exercise}`}
            onClick={() => setIsOpen(!isOpen)}
          >
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
          </button>
        )}
      </div>
      {onChange && !isFolded && (
        <div className="sets tinted" style={color(DIRECTIONS.gym.color)}>
          {item.sets.length > 0 && (
            <div className="set set-head" aria-hidden="true">
              <span className="set-reps">Reps</span>
              <span className="set-load">Weight, {units}</span>
            </div>
          )}
          <ol>
            {item.sets.map((set, i) => (
              <SetRow
                key={set.id}
                exercise={item.exercise}
                set={set}
                number={i + 1}
                letter={
                  partners.length > 0
                    ? String.fromCodePoint(65 + group.indexOf(item))
                    : ''
                }
                previous={previous}
                units={units}
                onChange={(edit) =>
                  changeSets((sets) =>
                    sets.map((other) =>
                      other.id === set.id ? edit(other) : other,
                    ),
                  )
                }
                onMark={(completed) => mark(set.id, completed)}
                onUseLast={
                  props.canLink && fillFromLast(set, previous, i) !== set
                    ? () => {
                        // The button goes away with the empty fields.
                        focusNext(`.set:nth-child(${i + 1}) .check`);
                        changeSets((sets) =>
                          sets.map((other) =>
                            other.id === set.id
                              ? fillFromLast(other, previous, i)
                              : other,
                          ),
                        );
                      }
                    : undefined
                }
                onRemove={() => {
                  focusNext(`.set:nth-child(${i + 1}) .set-remove`, '.add');
                  changeSets(
                    (sets) => sets.filter(({ id }) => id !== set.id),
                    `${item.exercise}: set ${i + 1} removed`,
                  );
                }}
              />
            ))}
          </ol>
          <div className="exercise-actions">
            <button
              type="button"
              className="add"
              aria-label={`${item.exercise}: add a set`}
              onClick={() => {
                const id = uid();
                changeSets((sets) => [...sets, emptySet(id)]);
              }}
            >
              <Icon name="plus" />
              Add a set
            </button>
            {canCopy && previous && (
              <button
                type="button"
                className="add"
                aria-label={`${item.exercise}: copy last time`}
                onClick={() => {
                  const ids = last.map(() => uid());
                  focusNext('.set .check:not(:disabled)');
                  changeSets(
                    (sets) => copyLastTime(sets, previous, ids),
                    `${item.exercise}: last time copied`,
                  );
                }}
              >
                <Icon name="copy" />
                Copy last time
              </button>
            )}
            {heavier && (
              <button
                type="button"
                className="add"
                aria-label={`${item.exercise}: ${STEP[units]} ${units} more than last time`}
                onClick={() => {
                  focusNext('.set:not([data-done]) .set-reps');
                  changeSets(
                    (sets) => withLoads(sets, heavier),
                    `${item.exercise}: ${STEP[units]} ${units} more than last time`,
                  );
                }}
              >
                <Icon name="chevron-up" />
                {isOneLoad
                  ? `Try ${loadLabel(load, units)}`
                  : `Try ${STEP[units]} ${units} more`}
              </button>
            )}
            {props.canLink &&
              item.groupId !== undefined &&
              partners.length > 0 && (
                <button
                  type="button"
                  className="add exercise-link"
                  aria-label={`${item.exercise}: split the superset`}
                  onClick={() => {
                    const { groupId = '' } = item;
                    onChange((all) => unlinkItems(all, groupId));
                  }}
                >
                  Split the superset
                </button>
              )}
            {props.canLink && partners.length === 0 && free.length > 0 && (
              <button
                type="button"
                className="add exercise-link"
                aria-label={`${item.exercise}: superset`}
                aria-expanded={isLinking}
                onClick={() => setIsLinking(!isLinking)}
              >
                <Icon name="repeat" />
                Superset
              </button>
            )}
            <button
              type="button"
              className="icon-button exercise-remove"
              aria-label={`Remove: ${item.exercise}`}
              onClick={props.onRemove}
            >
              <Icon name="trash-2" />
            </button>
          </div>
          {isLinking && partners.length === 0 && free.length > 0 && (
            <div
              className="chips"
              role="group"
              aria-label={`${item.exercise}: superset with`}
            >
              {free.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => {
                    const groupId = uid();
                    focusNext('.exercise-link');
                    setIsLinking(false);
                    onChange((all) =>
                      linkItems(all, item.id, other.id, groupId),
                    );
                  }}
                >
                  With {other.exercise}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
