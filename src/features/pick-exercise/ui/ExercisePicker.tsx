import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  findExercises,
  tidyName,
  type NamedExercise,
  type Planner,
} from '@/entities/planner/index.ts';
import { uid, useCombobox } from '@/shared/lib/index.ts';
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
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [isOpen, setOpen] = useState(false);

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
  useEffect(() => {
    if (isOpen) list.current?.scrollIntoView({ block: 'nearest' });
  }, [isOpen]);

  const pick = (index: number) => {
    const exercise =
      shown[index]?.exercise ?? (canCreate ? { id: uid(), name } : undefined);
    if (!exercise) return;
    setQuery('');
    choose(-1);
    setOpen(false);
    onPick({ id: exercise.id, name: exercise.name });
  };

  const { listId, choose, fieldProps, optionProps } = useCombobox({
    count,
    // Nothing typed, nothing chosen: Enter in an empty field adds no exercise.
    isFirstChosen: name !== '',
    onEnter: pick,
  });
  // A closed list opens first, and Escape closes it and not the dialog.
  const onKeyDown = (event: KeyboardEvent) => {
    const opens =
      ['ArrowDown', 'ArrowUp'].includes(event.key) ||
      (event.key === 'Enter' && !event.nativeEvent.isComposing);
    if (isOpen && event.key !== 'Escape') fieldProps.onKeyDown(event);
    else if (isOpen || opens) {
      event.preventDefault();
      setOpen(!isOpen);
    }
  };

  return (
    <div className="exercise-picker" onBlur={() => setOpen(false)}>
      <input
        {...fieldProps}
        className="field"
        aria-label={label ?? 'New exercise'}
        enterKeyHint="done"
        placeholder={label ?? 'Add an exercise'}
        value={query}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          choose(-1);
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
            {...optionProps(index)}
            key={item.exercise.id}
            className="found"
            onClick={() => pick(index)}
          >
            <b className="row-title">{item.exercise.name}</b>
            <span className="row-note">{aboutExercise(item)}</span>
          </div>
        ))}
        {found.length > SHOWN && (
          <p className="muted" role="presentation">
            {found.length - SHOWN} more. Add a word to narrow it down.
          </p>
        )}
        {canCreate && (
          <div
            {...optionProps(shown.length)}
            className="found"
            onClick={() => pick(shown.length)}
          >
            <b className="row-title">Create “{name}”</b>
            <span className="row-note">A new exercise of your own</span>
          </div>
        )}
      </div>
    </div>
  );
}
