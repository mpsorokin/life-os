import { useRef, useState } from 'react';
import { profileStore } from '@/entities/account/index.ts';
import {
  copyTemplateItem,
  exerciseName,
  findExercise,
  findWorkoutTemplate,
  hasTarget,
  isTemplateReady,
  moveTemplateItem,
  nameKey,
  removeWorkoutTemplate,
  saveWorkoutTemplate,
  templateItem,
  tidyGroups,
  useEditor,
  withoutTargets,
  WORKOUT_CATEGORIES,
  WORKOUT_CATEGORY_IDS,
  type Draft,
  type NamedExercise,
  type Planner,
  type WorkoutTemplate,
  type WorkoutTemplateItem,
} from '@/entities/planner/index.ts';
import { ExercisePicker } from '@/features/pick-exercise/index.ts';
import { uid, useFocusNext, useStoredValue } from '@/shared/lib/index.ts';
import { Dialog, FormActions, hasWrongField } from '@/shared/ui/index.ts';
import TemplateExercise from './TemplateExercise.tsx';
import './templateEditor.css';

interface Props {
  planner: Planner;
  // Without an id it is a new one, by hand or from a workout.
  template: Draft<WorkoutTemplate> | (() => Draft<WorkoutTemplate>);
  onSaved?: (name: string) => void;
  onClose: () => void;
}

const inItem = (id: string, field: string) =>
  `[data-item="${CSS.escape(id)}"] ${field}`;

// What to do in a workout and what to aim at, set by set. Nothing is stored until Save.
export function WorkoutTemplateEditor(props: Props) {
  const { planner, onSaved, onClose } = props;
  const { units } = useStoredValue(profileStore);
  const root = useRef<HTMLFormElement>(null);
  const focusNext = useFocusNext(root);
  const [said, setSaid] = useState(''); // where a moved exercise stands now
  const { value, patch, ready, submit, remove } = useEditor<
    Draft<WorkoutTemplate>
  >(props.template, {
    isReady: isTemplateReady,
    // The archive is not edited here, so what another tab has done with it stays.
    save: (draft, id) => (p) =>
      saveWorkoutTemplate(p, {
        ...draft,
        id,
        archived: findWorkoutTemplate(p, id)?.archived,
      }),
    remove: (id) => (p) => removeWorkoutTemplate(p, id),
    removed: 'Template deleted',
    onClose,
  });
  const { items } = value;
  const setItems = (next: WorkoutTemplateItem[]) =>
    patch({ items: tidyGroups(next) });

  // A new exercise is stored together with the template. Named here twice, it is one.
  const known = (exercise: NamedExercise): NamedExercise => {
    const same =
      !findExercise(planner, exercise.id) &&
      items.find((item) => nameKey(item.exercise) === nameKey(exercise.name));
    return same ? { ...exercise, id: same.exerciseId } : exercise;
  };

  const add = (picked: NamedExercise) => {
    const exercise = known(picked);
    const there = items.find((item) => item.exerciseId === exercise.id);
    if (there) {
      root.current
        ?.querySelector<HTMLElement>(inItem(there.id, 'input'))
        ?.focus();
      return;
    }
    const id = uid();
    focusNext(inItem(id, 'input'));
    setItems([...items, templateItem(exercise, id, uid)]);
  };

  const move = (item: WorkoutTemplateItem, step: 1 | -1) => {
    const next = moveTemplateItem(items, item.id, step);
    const [first, second] =
      step < 0 ? ['.move-up', '.move-down'] : ['.move-down', '.move-up'];
    focusNext(
      inItem(item.id, `${first}:not(:disabled)`),
      inItem(item.id, `${second}:not(:disabled)`),
    );
    const place = next.findIndex(({ id }) => id === item.id) + 1;
    setSaid(`${exerciseName(planner, item)}: ${place} of ${next.length}`);
    setItems(next);
  };

  return (
    <Dialog
      title={value.id ? 'Workout template' : 'New template'}
      onClose={onClose}
    >
      <form
        ref={root}
        className="program-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready || hasWrongField(root.current)) return;
          submit(event);
          onSaved?.(value.name.trim());
        }}
      >
        <div className="form-pair">
          <label>
            Name
            <input
              data-autofocus={value.id ? undefined : ''}
              placeholder="Upper body"
              value={value.name}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </label>
          <label>
            Category
            <select
              value={value.category ?? ''}
              onChange={(event) =>
                patch({
                  category: WORKOUT_CATEGORY_IDS.find(
                    (id) => id === event.target.value,
                  ),
                })
              }
            >
              <option value="">Not set</option>
              {WORKOUT_CATEGORY_IDS.map((id) => (
                <option key={id} value={id}>
                  {WORKOUT_CATEGORIES[id]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted">
          The numbers are targets. A workout shows them next to its empty
          fields, and only what you do counts.
        </p>
        <ul className="program-items">
          {items.map((item, i) => (
            <TemplateExercise
              key={item.id}
              planner={planner}
              items={items}
              item={item}
              units={units}
              known={known}
              onChange={setItems}
              onMove={(step) => move(item, step)}
              onCopy={() => {
                const id = uid();
                focusNext(inItem(id, 'input'));
                setItems(copyTemplateItem(items, item.id, id, uid));
              }}
              onRemove={() => {
                focusNext(
                  `.program-items > li:nth-child(${i + 1}) .program-remove`,
                  '.program-add input',
                );
                setItems(items.filter((other) => other !== item));
              }}
            />
          ))}
        </ul>
        <p className="program-said" aria-live="polite">
          {said}
        </p>
        <div className="program-add">
          <ExercisePicker planner={planner} onPick={add} />
          {items.some(({ sets }) => sets.some(hasTarget)) && (
            <button
              type="button"
              className="add"
              onClick={() => {
                focusNext('.program-items input');
                setItems(withoutTargets(items));
              }}
            >
              Clear all targets
            </button>
          )}
        </div>
        {!ready && (
          <p className="muted">
            A template needs a name and at least one exercise.
          </p>
        )}
        <FormActions ready={ready} onRemove={remove} />
      </form>
    </Dialog>
  );
}
