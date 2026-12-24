import { useState, type SubmitEvent } from 'react';
import {
  bestSet,
  changePlanner,
  changeWithUndo,
  finishWorkout,
  goalFor,
  previousOf,
  removeWorkout,
  saveWorkout,
  type Exercise,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { isDay, shortDate } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  workout: Workout;
  today: string;
  onStart: () => void;
}

export default function WorkoutCard(props: Props) {
  const { planner, workout, today, onStart } = props;
  const [name, setName] = useState('');
  const save = (patch: Partial<Workout>) =>
    changePlanner((p) => saveWorkout(p, { ...workout, ...patch }));
  const saveItem = (exercise: string, sets: Exercise['sets']) =>
    save({
      items: workout.items.map((item) =>
        item.exercise === exercise ? { ...item, sets } : item,
      ),
    });

  const addExercise = (event: SubmitEvent) => {
    event.preventDefault();
    const exercise = name.trim();
    const known = workout.items.some(
      (item) => item.exercise.toLowerCase() === exercise.toLowerCase(),
    );
    if (!exercise || known) return;
    save({ items: [...workout.items, { exercise, sets: [null, null, null] }] });
    setName('');
  };

  const about = (item: Exercise) => {
    const previous = previousOf(planner, workout, item.exercise);
    const goal = goalFor(planner, item.exercise);
    return [
      previous ? `В прошлый раз ${previous.sets.join(', ')}` : 'Первый раз',
      goal && `Цель навыка: ${goal}`,
    ]
      .filter(Boolean)
      .join('. ');
  };

  return (
    <section className="card">
      <div className="card-top">
        <h2>
          {workout.done
            ? `Тренировка, ${shortDate(workout.date)}`
            : 'Новая тренировка'}
        </h2>
        {!workout.done && (
          <input
            type="date"
            aria-label="День тренировки"
            max={today}
            value={workout.date}
            onChange={({ target: { value } }) => {
              if (isDay(value) && value <= today) save({ date: value });
            }}
          />
        )}
      </div>
      <ul className="exercises">
        {workout.items.map((item) => {
          const previous = previousOf(planner, workout, item.exercise);
          return (
            <li key={item.exercise}>
              <div>
                <b>{item.exercise}</b>
                <span>{about(item)}</span>
              </div>
              {workout.done ? (
                <p>{item.sets.join(' / ')}</p>
              ) : (
                <div className="sets">
                  {item.sets.map((reps, i) => (
                    <input
                      // Sets differ only by their place in the list
                      key={i}
                      inputMode="numeric"
                      aria-label={`${item.exercise}, подход ${i + 1}`}
                      value={reps ?? ''}
                      placeholder={String(previous?.sets[i] ?? '–')}
                      data-up={(reps ?? 0) > bestSet(previous) || undefined}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 3);
                        saveItem(
                          item.exercise,
                          item.sets.map((old, j) =>
                            j === i ? Number(digits) || null : old,
                          ),
                        );
                      }}
                    />
                  ))}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`${item.exercise}: ещё подход`}
                    onClick={() =>
                      saveItem(item.exercise, [...item.sets, null])
                    }
                  >
                    <Icon name="plus" />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Убрать: ${item.exercise}`}
                    onClick={() =>
                      save({ items: workout.items.filter((x) => x !== item) })
                    }
                  >
                    <Icon name="x" />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!workout.done && (
        <form className="exercise-new" onSubmit={addExercise}>
          <input
            aria-label="Новое упражнение"
            placeholder="Добавить упражнение"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" className="btn dark" disabled={!name.trim()}>
            Добавить
          </button>
        </form>
      )}
      <div className="form-actions">
        {workout.done ? (
          <>
            <button
              type="button"
              className="btn soft"
              onClick={() => save({ done: false })}
            >
              Исправить
            </button>
            <button type="button" className="btn" onClick={onStart}>
              Новая тренировка
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={!workout.items.some((item) => bestSet(item) > 0)}
            onClick={() =>
              changePlanner(
                (p) => finishWorkout(p, workout),
                'Тренировка записана',
              )
            }
          >
            Закончить тренировку
          </button>
        )}
        <button
          type="button"
          className="btn soft"
          onClick={() =>
            changeWithUndo(
              (p) => removeWorkout(p, workout.id),
              `Тренировка за ${shortDate(workout.date)} удалена`,
            )
          }
        >
          Удалить
        </button>
      </div>
    </section>
  );
}
