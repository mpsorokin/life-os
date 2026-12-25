import { useRef } from 'react';
import { profileStore } from '@/entities/account/index.ts';
import {
  findExercise,
  nameKey,
  newItem,
  type NamedExercise,
  type Planner,
  type Workout,
  type WorkoutItem,
} from '@/entities/planner/index.ts';
import { ExercisePicker } from '@/features/pick-exercise/index.ts';
import { uid, useFocusNext, useStoredValue } from '@/shared/lib/index.ts';
import { totalsLabel } from '../model/labels.ts';
import ExerciseBlock from './ExerciseBlock.tsx';

// `done` says what has happened, so that it can be taken back.
export type ChangeItems = (
  change: (items: WorkoutItem[]) => WorkoutItem[],
  done?: string,
) => void;

interface Props {
  planner: Planner;
  workout: Workout;
  canLink?: boolean; // into supersets, only while it is not finished
  onChange?: ChangeItems; // without it the sets are only read
  onMark?: (set: string, completed: boolean) => void; // while the workout goes on
}

// The exercises of a workout with their sets, last time and the goal of the skill
export default function Exercises(props: Props) {
  const { planner, workout, onChange } = props;
  const { units } = useStoredValue(profileStore);
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const totals = totalsLabel(workout, units);

  // One exercise stands in a workout once: picked again, it only gets the focus.
  const add = (exercise: NamedExercise) => {
    const isNew = !findExercise(planner, exercise.id);
    const there = workout.items.find(
      (item) =>
        item.exerciseId === exercise.id ||
        (isNew && nameKey(item.exercise) === nameKey(exercise.name)),
    );
    const id = there?.id ?? uid();
    const fields = ['.sets input', '.sets button', '.exercise-fold'].map(
      (field) => `[data-item="${CSS.escape(id)}"] ${field}`,
    );
    if (there)
      fields
        .flatMap((s) => root.current?.querySelector<HTMLElement>(s) ?? [])[0]
        ?.focus();
    else {
      focusNext(...fields);
      onChange?.((items) =>
        items.some((item) => item.exerciseId === exercise.id)
          ? items
          : [...items, newItem(id, exercise)],
      );
    }
  };

  return (
    <div ref={root}>
      <ul className="exercises">
        {workout.items.map((item, i) => (
          <ExerciseBlock
            key={item.id}
            planner={planner}
            workout={workout}
            item={item}
            units={units}
            canLink={props.canLink ?? false}
            onChange={onChange}
            onMark={props.onMark}
            onRemove={() => {
              const next = `.exercises > li:nth-child(${i + 1})`;
              focusNext(
                `${next} .exercise-remove`,
                `${next} .exercise-fold`,
                '.exercise-picker input',
              );
              onChange?.(
                (items) => items.filter(({ id }) => id !== item.id),
                `${item.exercise} removed`,
              );
            }}
          />
        ))}
      </ul>
      {totals && <p className="workout-totals">{totals}</p>}
      {onChange && <ExercisePicker planner={planner} onPick={add} />}
    </div>
  );
}
