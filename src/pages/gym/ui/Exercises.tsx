import { useState } from 'react';
import {
  bestSet,
  goalFor,
  previousOf,
  type Exercise,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';

type Change = (items: Exercise[]) => Exercise[];

interface Props {
  planner: Planner;
  workout: Workout;
  onChange?: (change: Change) => void; // without it the sets are only read
}

// The exercises of a workout with their sets, last time and the goal of the skill
export default function Exercises({ planner, workout, onChange }: Props) {
  const about = (item: Exercise) => {
    const previous = previousOf(planner, workout, item.exercise);
    const goal = goalFor(planner, item.exercise);
    return [
      previous ? `Last time ${previous.sets.join(', ')}` : 'First time',
      goal && `Skill goal: ${goal}`,
    ]
      .filter(Boolean)
      .join('. ');
  };

  return (
    <>
      <ul className="exercises">
        {workout.items.map((item) => (
          <li key={item.exercise}>
            <div>
              <b>{item.exercise}</b>
              <span>{about(item)}</span>
            </div>
            {onChange ? (
              <Sets
                item={item}
                previous={previousOf(planner, workout, item.exercise)}
                onChange={onChange}
              />
            ) : (
              <p>{item.sets.join(' / ')}</p>
            )}
          </li>
        ))}
      </ul>
      {onChange && <NewExercise onChange={onChange} />}
    </>
  );
}

function Sets(props: {
  item: Exercise;
  previous: Exercise | undefined;
  onChange: (change: Change) => void;
}) {
  const { item, previous, onChange } = props;
  const { exercise } = item;
  const changeSets = (change: (sets: Exercise['sets']) => Exercise['sets']) =>
    onChange((items) =>
      items.map((other) =>
        other.exercise === exercise
          ? { ...other, sets: change(other.sets) }
          : other,
      ),
    );
  return (
    <div className="sets">
      {item.sets.map((reps, i) => (
        <input
          // Sets differ only by their place in the list
          key={i}
          inputMode="numeric"
          aria-label={`${exercise}, set ${i + 1}`}
          value={reps ?? ''}
          placeholder={String(previous?.sets[i] ?? '–')}
          data-up={(reps ?? 0) > bestSet(previous) || undefined}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 3);
            changeSets((sets) =>
              sets.map((old, j) => (j === i ? Number(digits) || null : old)),
            );
          }}
        />
      ))}
      <button
        type="button"
        className="icon-button"
        aria-label={`${exercise}: add a set`}
        onClick={() => changeSets((sets) => [...sets, null])}
      >
        <Icon name="plus" />
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={`Remove: ${exercise}`}
        onClick={() =>
          onChange((items) =>
            items.filter((other) => other.exercise !== exercise),
          )
        }
      >
        <Icon name="x" />
      </button>
    </div>
  );
}

function NewExercise({ onChange }: { onChange: (change: Change) => void }) {
  const [name, setName] = useState('');
  return (
    <form
      className="exercise-new"
      onSubmit={(event) => {
        event.preventDefault();
        const exercise = name.trim();
        if (!exercise) return;
        onChange((items) =>
          items.some(
            (item) => item.exercise.toLowerCase() === exercise.toLowerCase(),
          )
            ? items
            : [...items, { exercise, sets: [null, null, null] }],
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
