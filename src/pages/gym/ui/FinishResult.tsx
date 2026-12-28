import { profileStore } from '@/entities/account/index.ts';
import {
  findExercise,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { gymValueLabel } from '@/features/pick-exercise/index.ts';
import { counted, useStoredValue } from '@/shared/lib/index.ts';
import { outcomesOf } from '../model/outcome.ts';

interface Props {
  planner: Planner;
  workout: Workout;
  steps: string[]; // that it has closed
}

// Right after a workout is finished: what was recorded and what it has brought
export default function FinishResult({ planner, workout, steps }: Props) {
  const { units } = useStoredValue(profileStore);
  const sets = workout.items.flatMap((item) => item.sets).length;
  const outcomes = outcomesOf(planner, workout.id);
  return (
    <section className="box workout-result" aria-label="What it has brought">
      <p>
        <b>
          Recorded: {counted(sets, 'set')} of{' '}
          {counted(workout.items.length, 'exercise')}.
        </b>
      </p>
      {outcomes.length + steps.length > 0 && (
        <ul>
          {outcomes.map(({ exerciseId, metric, result }) => (
            <li key={exerciseId}>
              {result.mark === 'record' ? 'New record' : 'Matched best'},{' '}
              {findExercise(planner, exerciseId)?.name ?? 'an exercise'}:{' '}
              <b>{gymValueLabel(metric, result.value, units)}</b>
            </li>
          ))}
          {steps.map((step) => (
            <li key={step}>Step closed, {step}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
