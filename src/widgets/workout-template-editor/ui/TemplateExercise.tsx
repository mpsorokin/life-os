import { useRef, useState } from 'react';
import {
  formatLoad,
  parseLoad,
  type WeightUnit,
} from '@/entities/account/index.ts';
import {
  addTemplateSet,
  exerciseName,
  findExercise,
  groupOf,
  linkItems,
  moveTemplateItem,
  parseReps,
  replaceExercise,
  unlinkItems,
  type NamedExercise,
  type Planner,
  type SetTarget,
  type WorkoutTemplateItem,
} from '@/entities/planner/index.ts';
import { ExercisePicker } from '@/features/pick-exercise/index.ts';
import { uid, useFocusNext } from '@/shared/lib/index.ts';
import { Icon, NumberInput } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  items: WorkoutTemplateItem[];
  item: WorkoutTemplateItem;
  units: WeightUnit;
  known: (exercise: NamedExercise) => NamedExercise;
  onChange: (items: WorkoutTemplateItem[]) => void;
  onMove: (step: 1 | -1) => void;
  onCopy: () => void;
  onRemove: () => void;
}

// One exercise of a template: its place, the target of each set and what can be done
// with it
export default function TemplateExercise(props: Props) {
  const { planner, items, item, units, onChange } = props;
  const { id, groupId, sets } = item;
  const root = useRef<HTMLLIElement>(null);
  const focusNext = useFocusNext(root);
  const [isLinking, setIsLinking] = useState(false);
  const [isReplacing, setIsReplacing] = useState(false);

  const name = exerciseName(planner, item);
  const isArchived = Boolean(findExercise(planner, item.exerciseId)?.archived);
  const partners = groupOf(items, item).filter((other) => other !== item);
  const free = items.filter(
    (other) => other !== item && other.groupId === undefined,
  );
  const canLink = partners.length === 0 && free.length > 0;

  const change = (next: WorkoutTemplateItem) =>
    onChange(items.map((other) => (other === item ? next : other)));
  const aim = (set: string, target: Partial<SetTarget>) =>
    change({
      ...item,
      sets: sets.map((one) => (one.id === set ? { ...one, ...target } : one)),
    });

  const about = [
    isArchived && 'Archived',
    partners.length > 0 &&
      `Superset with ${partners.map((other) => exerciseName(planner, other)).join(', ')}`,
  ]
    .filter(Boolean)
    .join('. ');

  const moveButton = (step: 1 | -1) => (
    <button
      type="button"
      className={`icon-button ${step < 0 ? 'move-up' : 'move-down'}`}
      aria-label={`Move ${step < 0 ? 'up' : 'down'}: ${name}`}
      disabled={moveTemplateItem(items, id, step) === items}
      onClick={() => props.onMove(step)}
    >
      <Icon name={step < 0 ? 'chevron-up' : 'chevron-down'} />
    </button>
  );

  return (
    <li ref={root} data-item={id} data-group={partners.length > 0 || undefined}>
      <div className="program-top">
        <div>
          <b>{name}</b>
          {about && <span>{about}</span>}
        </div>
        {moveButton(-1)}
        {moveButton(1)}
      </div>
      {isArchived && !isReplacing && (
        <button
          type="button"
          className="btn soft"
          aria-label={`Replace: ${name}`}
          onClick={() => {
            focusNext('.exercise-picker input');
            setIsReplacing(true);
          }}
        >
          Replace it
        </button>
      )}
      {isArchived && isReplacing && (
        <ExercisePicker
          planner={planner}
          label={`Instead of ${name}`}
          onPick={(exercise) => {
            focusNext('.program-set input');
            setIsReplacing(false);
            change(replaceExercise(item, props.known(exercise)));
          }}
        />
      )}
      <div className="program-set program-head" aria-hidden="true">
        <span className="program-reps">Reps</span>
        <span className="program-load">Weight, {units}</span>
      </div>
      <ol>
        {sets.map((set, i) => (
          <li key={set.id} className="program-set">
            <span>{i + 1}</span>
            <NumberInput
              className="program-reps"
              label={`${name}, set ${i + 1}, target reps`}
              inputMode="numeric"
              hint="Reps are a whole number from 1 to 999."
              placeholder="–"
              value={set.reps}
              parse={parseReps}
              format={String}
              onChange={(reps) => aim(set.id, { reps })}
            />
            <NumberInput
              className="program-load"
              label={`${name}, set ${i + 1}, target weight, ${units}`}
              inputMode="decimal"
              hint={`A weight is a number like 42.5, up to ${formatLoad(1000, units)} ${units}.`}
              placeholder="–"
              value={set.loadKg}
              parse={(text) => parseLoad(text, units)}
              format={(kg) => formatLoad(kg, units)}
              onChange={(loadKg) => aim(set.id, { loadKg })}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove: ${name}, set ${i + 1}`}
              disabled={sets.length === 1} // the exercise itself has a button
              onClick={() => {
                focusNext(
                  `.program-set:nth-child(${i + 1}) button:not(:disabled)`,
                  '.add',
                );
                change({ ...item, sets: sets.filter((one) => one !== set) });
              }}
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ol>
      <div className="program-actions">
        <button
          type="button"
          className="add"
          aria-label={`${name}: add a set`}
          onClick={() => change(addTemplateSet(item, uid()))}
        >
          <Icon name="plus" />
          Add a set
        </button>
        {groupId !== undefined && partners.length > 0 && (
          <button
            type="button"
            className="add program-link"
            aria-label={`${name}: split the superset`}
            onClick={() => {
              focusNext('.program-link');
              onChange(unlinkItems(items, groupId));
            }}
          >
            Split the superset
          </button>
        )}
        {canLink && (
          <button
            type="button"
            className="add program-link"
            aria-label={`${name}: superset`}
            aria-expanded={isLinking}
            onClick={() => setIsLinking(!isLinking)}
          >
            <Icon name="repeat" />
            Superset
          </button>
        )}
        <button
          type="button"
          className="icon-button program-copy"
          title="Duplicate"
          aria-label={`Duplicate: ${name}`}
          onClick={props.onCopy}
        >
          <Icon name="copy" />
        </button>
        <button
          type="button"
          className="icon-button program-remove"
          title="Remove"
          aria-label={`Remove: ${name}`}
          onClick={props.onRemove}
        >
          <Icon name="trash-2" />
        </button>
      </div>
      {isLinking && canLink && (
        <div
          className="chips"
          role="group"
          aria-label={`${name}: superset with`}
        >
          {free.map((other) => (
            <button
              key={other.id}
              type="button"
              onClick={() => {
                focusNext('.program-link');
                setIsLinking(false);
                onChange(linkItems(items, id, other.id, uid()));
              }}
            >
              With {exerciseName(planner, other)}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}
