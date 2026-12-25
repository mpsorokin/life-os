import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  findExercises,
  tidyName,
  type NamedExercise,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { aboutExercise } from '../model.ts';
import './exercisePicker.css';

const SHOWN = 20;

interface Props {
  planner: Planner;
  label?: string; // what is picked, if it is not one more exercise
  // One that is not in the catalogue yet has a new id.
  onPick: (exercise: NamedExercise) => void;
}

// A field with the exercises of the catalogue under it. The focus stays in the field,
// arrows choose, Enter takes, Escape closes the list and not the dialog around it.
export function ExercisePicker({ planner, label, onPick }: Props) {
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [isOpen, setOpen] = useState(false);
  const [chosen, setChosen] = useState(-1);

  const name = tidyName(query);
  // An archived one is offered only to those who know its name.
  const found = isOpen
    ? findExercises(planner, name).filter(
        ({ exercise, isExact }) => !exercise.archived || isExact,
      )
    : [];
  const shown = found.slice(0, SHOWN);
  const canCreate = name !== '' && isOpen && !shown.some((e) => e.isExact);
  const count = shown.length + Number(canCreate);
  // Nothing typed, nothing chosen: Enter in an empty field adds no exercise.
  const active = Math.min(name ? Math.max(chosen, 0) : chosen, count - 1);
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = active < 0 ? undefined : optionId(active);

  useEffect(() => {
    if (isOpen) list.current?.scrollIntoView({ block: 'nearest' });
  }, [isOpen]);
  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const pick = (index: number) => {
    const exercise =
      shown[index]?.exercise ?? (canCreate ? { id: uid(), name } : undefined);
    if (!exercise) return;
    setQuery('');
    setChosen(-1);
    setOpen(false);
    onPick({ id: exercise.id, name: exercise.name });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      setOpen(false);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (!isOpen) setOpen(true);
      else if (count > 0)
        setChosen(
          active < 0 && step < 0 ? count - 1 : (active + step + count) % count,
        );
    }
    // Enter also ends a word in some input methods.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (isOpen) pick(active);
    else setOpen(true);
  };

  return (
    <div className="exercise-picker" onBlur={() => setOpen(false)}>
      <input
        className="field"
        type="text"
        role="combobox"
        aria-label={label ?? 'New exercise'}
        aria-expanded={isOpen && count > 0}
        aria-controls={listId}
        aria-activedescendant={activeId}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="done"
        placeholder={label ?? 'Add an exercise'}
        value={query}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setChosen(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label="Exercises"
        hidden={!isOpen || count === 0}
        // The focus stays in the field, so the list does not close under the finger.
        onMouseDown={(event) => event.preventDefault()}
      >
        {shown.map((item, index) => (
          <div
            key={item.exercise.id}
            id={optionId(index)}
            role="option"
            className="found"
            aria-selected={index === active}
            onClick={() => pick(index)}
          >
            <b>{item.exercise.name}</b>
            <span>{aboutExercise(item)}</span>
          </div>
        ))}
        {found.length > SHOWN && (
          <p className="muted" role="presentation">
            {found.length - SHOWN} more. Add a word to narrow it down.
          </p>
        )}
        {canCreate && (
          <div
            id={optionId(shown.length)}
            role="option"
            className="found"
            aria-selected={active === shown.length}
            onClick={() => pick(shown.length)}
          >
            <b>Create “{name}”</b>
            <span>A new exercise of your own</span>
          </div>
        )}
      </div>
    </div>
  );
}
