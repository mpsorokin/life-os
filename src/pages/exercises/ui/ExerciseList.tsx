import { useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  MUSCLE_IDS,
  MUSCLES,
  tidyName,
  type FoundExercise,
  type Planner,
} from '@/entities/planner/index.ts';
import { aboutExercise } from '@/features/pick-exercise/index.ts';
import { useFocusNext } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { listOf, readFilters } from '../model/filters.ts';

interface Props {
  planner: Planner;
  params: URLSearchParams;
  openId: string | null;
  linkTo: (id: string) => string;
  onChange: (patch: Record<string, string>) => void; // '' takes it away
  onCreate: (name: string) => void;
}

export default function ExerciseList(props: Props) {
  const { planner, params, openId, linkTo, onChange, onCreate } = props;
  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const [withArchived, setWithArchived] = useState(false);
  const filters = readFilters(params);
  const name = tidyName(filters.name);
  const { active, archived, isKnown } = listOf(planner, filters);
  const isFiltered = Boolean(name || filters.muscle);

  const rows = (list: FoundExercise[], label: string) => (
    <ul className="exercise-rows" aria-label={label}>
      {list.map((found) => (
        <li key={found.exercise.id}>
          <Link
            to={linkTo(found.exercise.id)}
            aria-current={found.exercise.id === openId || undefined}
          >
            <b>{found.exercise.name}</b>
            <span>{aboutExercise(found)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section ref={root} className="card exercise-list" aria-label="Catalogue">
      <div className="card-top">
        <h2>Catalogue</h2>
        <span aria-live="polite">{active.length}</span>
      </div>
      <div className="exercise-filters form">
        <input
          type="search"
          aria-label="Find an exercise"
          placeholder="Find by name"
          value={filters.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <select
          aria-label="Muscle group"
          value={filters.muscle}
          onChange={(event) => onChange({ muscle: event.target.value })}
        >
          <option value="">All groups</option>
          {MUSCLE_IDS.map((id) => (
            <option key={id} value={id}>
              {MUSCLES[id]}
            </option>
          ))}
        </select>
      </div>
      {active.length > 0 && rows(active, 'Exercises')}
      {active.length === 0 && (
        <p className="muted">
          {archived.length > 0
            ? 'Only archived exercises match.'
            : 'No exercises match.'}
        </p>
      )}
      {active.length === 0 && name && !isKnown && (
        <button type="button" className="add" onClick={() => onCreate(name)}>
          <Icon name="plus" />
          Create “{name}”
        </button>
      )}
      {archived.length > 0 && (
        <button
          type="button"
          className="add"
          aria-expanded={withArchived}
          onClick={() => setWithArchived(!withArchived)}
        >
          <Icon name={withArchived ? 'chevron-up' : 'chevron-down'} />
          {withArchived ? 'Hide archived' : `Show archived: ${archived.length}`}
        </button>
      )}
      {withArchived && archived.length > 0 && rows(archived, 'Archived')}
      {isFiltered && (
        <button
          type="button"
          className="add"
          onClick={() => {
            focusNext('input');
            onChange({ name: '', muscle: '' });
          }}
        >
          Clear the filters
        </button>
      )}
    </section>
  );
}
