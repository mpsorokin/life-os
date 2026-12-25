import { useState } from 'react';
import {
  useLocation,
  useNavigate,
  useSearchParams,
  type Location,
} from 'react-router';
import {
  findExercise,
  usePlanner,
  type ExerciseDefinition,
} from '@/entities/planner/index.ts';
import { PATHS, pathTo } from '@/shared/config/index.ts';
import { useReveal, useToday } from '@/shared/lib/index.ts';
import { PageHead } from '@/shared/ui/index.ts';
import { GymTabs } from '@/widgets/section-tabs/index.ts';
import { readMetric } from '../model/filters.ts';
import ExerciseCard, { NoExercise } from './ExerciseCard.tsx';
import ExerciseEditor from './ExerciseEditor.tsx';
import ExerciseList from './ExerciseList.tsx';
import './exercises.css';

interface Step {
  step: string;
}

type Open = { exercise: ExerciseDefinition } | { name: string };

// The catalogue on the left, the chosen exercise on the right. On a phone one of them
// at a time. Both the choice and the filters are in the address.
export default function ExercisesPage() {
  const planner = usePlanner(useToday());
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation() as Location<Step | null>;
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Open | null>(null);

  const asked = params.get('exercise');
  const exercise = asked === null ? undefined : findExercise(planner, asked);
  // A change of the filters is a step of its own for the router. It remembers the
  // one before it, so the focus stays in the filter.
  const step = state?.step ?? key;
  useReveal(asked, step);

  const filters = new URLSearchParams(params);
  filters.delete('exercise');
  filters.delete('metric'); // each exercise begins with its own
  const kept = filters.toString();
  const list = `${PATHS.exercises}${kept && `?${kept}`}`;
  const linkTo = (id: string) => pathTo.exercise(id) + (kept && `&${kept}`);

  const filter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(patch))
      if (value) next.set(name, value);
      else next.delete(name);
    void setParams(next, {
      replace: true,
      preventScrollReset: true,
      flushSync: true, // the field shows what the address says
      state: { step } satisfies Step,
    });
  };

  return (
    <>
      <PageHead title="Exercises">
        <GymTabs />
        <button
          type="button"
          className="btn"
          onClick={() => setEditing({ name: '' })}
        >
          New exercise
        </button>
      </PageHead>
      <div className="exercises-main" data-open={asked !== null || undefined}>
        <ExerciseList
          planner={planner}
          params={params}
          openId={asked}
          linkTo={linkTo}
          onChange={filter}
          onCreate={(name) => setEditing({ name })}
        />
        {exercise ? (
          <ExerciseCard
            key={exercise.id}
            planner={planner}
            exercise={exercise}
            listPath={list}
            metric={readMetric(params)}
            onMetric={(metric) => filter({ metric })}
            onEdit={() => setEditing({ exercise })}
            onRemoved={() => navigate(list, { replace: true, flushSync: true })}
          />
        ) : (
          <NoExercise asked={asked} listPath={list} />
        )}
      </div>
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
