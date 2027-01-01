import { useRef } from 'react';
import { Link } from 'react-router';
import {
  MUSCLE_IDS,
  MUSCLES,
  tidyName,
  type FoundExercise,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, useFocusNext } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { listOf, readFilters } from '../model/filters.ts';
import ExerciseImage from './ExerciseImage.tsx';

interface Props {
  planner: Planner;
  params: URLSearchParams;
  linkTo: (id: string) => string;
  onChange: (patch: Record<string, string>) => void; // '' takes it away
  onCreate: (name: string) => void;
}

export default function ExerciseList(props: Props) {
  const { planner, params, linkTo, onChange, onCreate } = props;
  const root = useRef<HTMLElement>(null);
  const focusNext = useFocusNext(root);
  const withArchived = params.get('archived') === '1';
  const filters = readFilters(params);
  const name = tidyName(filters.name);
  const { active, archived, isKnown } = listOf(planner, filters);
  const isFiltered = Boolean(name || filters.muscle);

  const recent = isFiltered
    ? []
    : active.filter((item) => item.last).slice(0, 4);
  const rest = active.slice(recent.length);

  const rows = (list: FoundExercise[], label: string) => (
    <ul className="exercise-grid" aria-label={label}>
      {list.map(({ exercise }) => (
        <li key={exercise.id}>
          <Link className="card exercise-tile" to={linkTo(exercise.id)}>
            <ExerciseImage exercise={exercise} />
            <span className="exercise-caption">
              <span>
                <b>{exercise.name}</b>
                <small>
                  {exercise.muscle
                    ? MUSCLES[exercise.muscle]
                    : exercise.equipment || 'Custom'}
                </small>
              </span>
              <Icon name="chevron-right" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section ref={root} className="exercise-list" aria-label="Catalogue">
      <div className="exercise-filters form">
        <label>
          <Icon name="search" />
          <input
            type="search"
            aria-label="Find an exercise"
            placeholder="Find an exercise"
            value={filters.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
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
        <span aria-live="polite">{counted(active.length, 'exercise')}</span>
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
      </div>

      {recent.length > 0 && (
        <section className="card exercise-recent">
          <h2>Recently used</h2>
          {rows(recent, 'Recently used')}
        </section>
      )}
      {rest.length > 0 && (
        <section className="card exercise-directory">
          <h2>{recent.length ? 'More exercises' : 'Exercise list'}</h2>
          {rows(rest, 'Exercises')}
        </section>
      )}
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
          onClick={() => onChange({ archived: withArchived ? '' : '1' })}
        >
          <Icon name={withArchived ? 'chevron-up' : 'chevron-down'} />
          {withArchived ? 'Hide archived' : `Show archived: ${archived.length}`}
        </button>
      )}
      {withArchived && archived.length > 0 && rows(archived, 'Archived')}
    </section>
  );
}
