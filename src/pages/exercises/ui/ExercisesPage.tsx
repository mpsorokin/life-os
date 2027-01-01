import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  findExercise,
  usePlanner,
  type ExerciseDefinition,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { useFilters, useReveal, useToday } from '@/shared/lib/index.ts';
import { GymTabs, LifestyleHead } from '@/widgets/section-tabs/index.ts';
import { readMetric } from '../model/filters.ts';
import ExerciseCard, { NoExercise } from './ExerciseCard.tsx';
import ExerciseEditor from './ExerciseEditor.tsx';
import ExerciseList from './ExerciseList.tsx';
import './exercises.css';

type Open = { exercise: ExerciseDefinition } | { name: string };

// The catalogue and each exercise have their own address, including the filters.
export default function ExercisesPage() {
  const planner = usePlanner(useToday());
  // The metric is not of the list: each exercise begins with its own.
  const { params, kept, step, change } = useFilters('exercise', 'metric');
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Open | null>(null);

  const asked = params.get('exercise');
  const exercise = asked === null ? undefined : findExercise(planner, asked);
  useReveal(asked, step);

  const list = `${PATHS.exercises}${kept && `?${kept}`}`;
  const linkTo = (id: string) => pathTo.exercise(id) + (kept && `&${kept}`);

  return (
    <>
      <LifestyleHead
        gym
        title="Exercises"
        action={
          <button
            type="button"
            className="btn"
            onClick={() => setEditing({ name: '' })}
          >
            New exercise
          </button>
        }
      >
        <GymTabs />
      </LifestyleHead>
      {asked === null ? (
        <ExerciseList
          planner={planner}
          params={params}
          linkTo={linkTo}
          onChange={change}
          onCreate={(name) => setEditing({ name })}
        />
      ) : exercise ? (
        <ExerciseCard
          key={exercise.id}
          planner={planner}
          exercise={exercise}
          listPath={list}
          metric={readMetric(params)}
          onMetric={(metric) => change({ metric })}
          onEdit={() => setEditing({ exercise })}
          onRemoved={() => navigate(list, { replace: true, flushSync: true })}
        />
      ) : (
        <NoExercise asked={asked} listPath={list} />
      )}
      {editing && (
        <ExerciseEditor
          planner={planner}
          exercise={'exercise' in editing ? editing.exercise : undefined}
          name={'name' in editing ? editing.name : ''}
          onOpen={(id) => void navigate(linkTo(id))}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
