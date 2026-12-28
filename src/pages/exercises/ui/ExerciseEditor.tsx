import { useId, useState } from 'react';
import {
  changePlanner,
  findExercise,
  MUSCLE_IDS,
  MUSCLES,
  nameKey,
  saveExercise,
  takenName,
  tidyName,
  type ExerciseDefinition,
  type Muscle,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  exercise: ExerciseDefinition | undefined; // not set: a new one
  name: string; // of a new one
  onOpen: (id: string) => void; // shows the exercise on the page
  onClose: () => void;
}

export default function ExerciseEditor(props: Props) {
  const { planner, exercise, onOpen, onClose } = props;
  const takenId = useId();
  const [name, setName] = useState(exercise?.name ?? props.name);
  const [others, setOthers] = useState(exercise?.aliases.join(', ') ?? '');
  const [muscle, setMuscle] = useState<Muscle | null>(exercise?.muscle ?? null);
  const [equipment, setEquipment] = useState(exercise?.equipment ?? '');
  const aliases = others.split(',').filter((alias) => alias.trim());
  const taken = takenName(planner, [name, ...aliases], exercise?.id);
  const ready = tidyName(name) !== '' && !taken;

  return (
    <Dialog title={exercise ? 'Exercise' : 'New exercise'} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!ready) return;
          const id = exercise?.id ?? uid();
          changePlanner((p) =>
            saveExercise(p, {
              // What another tab has changed meanwhile, such as the archive, stays.
              ...(findExercise(p, id) ?? { id, measure: 'reps' }),
              name,
              aliases,
              muscle,
              equipment: tidyName(equipment) || undefined,
            }),
          );
          onClose();
          if (!exercise) onOpen(id);
        }}
      >
        <label>
          Name
          <input
            data-autofocus
            value={name}
            aria-invalid={taken ? true : undefined}
            aria-describedby={taken ? takenId : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="form-pair">
          <label>
            Muscle group
            <select
              value={muscle ?? ''}
              onChange={(event) =>
                setMuscle(
                  MUSCLE_IDS.find((id) => id === event.target.value) ?? null,
                )
              }
            >
              <option value="">Not set</option>
              {MUSCLE_IDS.map((id) => (
                <option key={id} value={id}>
                  {MUSCLES[id]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Equipment
            <input
              value={equipment}
              placeholder="Optional"
              onChange={(event) => setEquipment(event.target.value)}
            />
          </label>
        </div>
        <label>
          Other names, with commas between them
          <input
            value={others}
            placeholder="It is found by them too"
            onChange={(event) => setOthers(event.target.value)}
          />
        </label>
        {exercise && (
          <p className="muted">
            Past workouts keep the name they have. After a new one the exercise
            is still found by the old.
          </p>
        )}
        {taken && (
          <div className="box strong exercise-taken" id={takenId} role="alert">
            <p>
              “{taken.name}” is there already
              {nameKey(taken.exercise.name) !== nameKey(taken.name) &&
                `, as ${taken.exercise.name}`}
              {taken.exercise.archived && ', in the archive'}.
            </p>
            <button
              type="button"
              className="btn soft"
              onClick={() => {
                onClose();
                onOpen(taken.exercise.id);
              }}
            >
              Open {taken.exercise.name}
            </button>
          </div>
        )}
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!ready}>
            {exercise ? 'Save' : 'Add'}
          </button>
          <button type="button" className="btn soft" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
