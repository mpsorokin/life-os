import { useRef, useState } from 'react';
import { profileStore, type WeightUnit } from '@/entities/account/index.ts';
import {
  DIRECTIONS,
  emptySet,
  goalFor,
  newItem,
  previousOf,
  type Planner,
  type Workout,
  type WorkoutItem,
  type WorkoutSet,
} from '@/entities/planner/index.ts';
import { uid, useFocusNext, useStoredValue } from '@/shared/lib/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';
import { setsLabel, totalsLabel } from '../model/labels.ts';
import SetRow from './SetRow.tsx';

// `removed` says what has gone, so that it can be brought back.
export type ChangeItems = (
  change: (items: WorkoutItem[]) => WorkoutItem[],
  removed?: string,
) => void;

interface Props {
  planner: Planner;
  workout: Workout;
  onChange?: ChangeItems; // without it the sets are only read
}

// The exercises of a workout with their sets, last time and the goal of the skill
export default function Exercises({ planner, workout, onChange }: Props) {
  const { units } = useStoredValue(profileStore);
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const totals = totalsLabel(workout, units);
  const about = (item: WorkoutItem, previous: WorkoutItem | undefined) => {
    const goal = goalFor(planner, item.exercise);
    return [
      !previous && 'First time',
      previous && !onChange && `Last time ${setsLabel(previous, units)}`,
      goal && `Skill goal: ${goal}`,
    ]
      .filter(Boolean)
      .join('. ');
  };

  return (
    <div ref={root}>
      <ul className="exercises">
        {workout.items.map((item, i) => {
          const previous = previousOf(planner, workout, item.exercise);
          return (
            <li key={item.id}>
              <div className="exercise-top">
                <div>
                  <b>{item.exercise}</b>
                  <span>{about(item, previous)}</span>
                </div>
                {onChange ? (
                  <button
                    type="button"
                    className="icon-button exercise-remove"
                    aria-label={`Remove: ${item.exercise}`}
                    onClick={() => {
                      focusNext(
                        `.exercises > li:nth-child(${i + 1}) .exercise-remove`,
                        '.exercise-new input',
                      );
                      onChange(
                        (items) => items.filter(({ id }) => id !== item.id),
                        `${item.exercise} removed`,
                      );
                    }}
                  >
                    <Icon name="x" />
                  </button>
                ) : (
                  <p>{setsLabel(item, units, ' / ')}</p>
                )}
              </div>
              {onChange && (
                <Sets
                  item={item}
                  previous={previous}
                  units={units}
                  onChange={onChange}
                />
              )}
            </li>
          );
        })}
      </ul>
      {totals && <p className="workout-totals">{totals}</p>}
      {onChange && <NewExercise onChange={onChange} />}
    </div>
  );
}

function Sets(props: {
  item: WorkoutItem;
  previous: WorkoutItem | undefined;
  units: WeightUnit;
  onChange: ChangeItems;
}) {
  const { item, previous, units, onChange } = props;
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useFocusNext(root);
  const change = (
    next: (sets: WorkoutSet[]) => WorkoutSet[],
    removed?: string,
  ) =>
    onChange(
      (items) =>
        items.map((other) =>
          other.id === item.id ? { ...other, sets: next(other.sets) } : other,
        ),
      removed,
    );
  return (
    <div ref={root} className="sets tinted" style={color(DIRECTIONS.gym.color)}>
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
            previous={previous}
            units={units}
            onChange={(edit) =>
              change((sets) =>
                sets.map((other) =>
                  other.id === set.id ? edit(other) : other,
                ),
              )
            }
            onRemove={() => {
              focusNext(`.set:nth-child(${i + 1}) .set-remove`, '.add');
              change(
                (sets) => sets.filter(({ id }) => id !== set.id),
                `${item.exercise}: set ${i + 1} removed`,
              );
            }}
          />
        ))}
      </ol>
      <button
        type="button"
        className="add"
        aria-label={`${item.exercise}: add a set`}
        onClick={() => {
          const id = uid();
          change((sets) => [...sets, emptySet(id)]);
        }}
      >
        <Icon name="plus" />
        Add a set
      </button>
    </div>
  );
}

function NewExercise({ onChange }: { onChange: ChangeItems }) {
  const [name, setName] = useState('');
  return (
    <form
      className="exercise-new"
      onSubmit={(event) => {
        event.preventDefault();
        const exercise = name.trim();
        if (!exercise) return;
        const id = uid();
        onChange((items) =>
          items.some(
            (item) => item.exercise.toLowerCase() === exercise.toLowerCase(),
          )
            ? items
            : [...items, newItem(id, exercise)],
        );
        setName('');
      }}
    >
      <input
        aria-label="New exercise"
        placeholder="Add an exercise"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button type="submit" className="btn dark" disabled={!name.trim()}>
        Add
      </button>
    </form>
  );
}
