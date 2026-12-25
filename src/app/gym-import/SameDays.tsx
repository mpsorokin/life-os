import {
  doneItems,
  workoutTitle,
  type SameDay,
  type Workout,
} from '@/entities/planner/index.ts';
import { counted, fullDate } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';

const WAYS = [
  ['add', 'Add'],
  ['skip', 'Skip'],
] as const;
const wayOf = (isAdded: boolean | undefined) => (isAdded ? 'add' : 'skip');

const sizeOf = (items: { sets: unknown[] }[]) =>
  `${counted(items.length, 'exercise')}, ${counted(
    items.reduce((sum, { sets }) => sum + sets.length, 0),
    'set',
  )}`;
const present = (workout: Workout) =>
  `“${workoutTitle(workout)}” (${workout.done ? sizeOf(doneItems(workout)) : 'not finished'})`;

interface Props {
  days: SameDay[];
  add: Record<string, boolean>; // by the key of a workout
  onChange: (patch: Record<string, boolean>) => void;
}

// Only the day is the same, so these may be other workouts or other versions of one.
export default function SameDays({ days, add, onChange }: Props) {
  const ways = new Set(days.map(({ workout }) => wayOf(add[workout.key])));
  const [way] = ways;
  return (
    <section aria-label="Several workouts on one day">
      <h3>Several workouts on one day</h3>
      {days.length > 1 && (
        <div className="gym-choice">
          <b>All of them</b>
          <Segment
            label="All of them"
            options={WAYS}
            value={ways.size === 1 ? way : undefined}
            onChange={(next) =>
              onChange(
                Object.fromEntries(
                  days.map(({ workout }) => [workout.key, next === 'add']),
                ),
              )
            }
          />
        </div>
      )}
      <ul className="gym-choices">
        {days.map(({ workout: { key, date, items }, there }) => (
          <li key={key} className="gym-choice">
            <div>
              <b>{fullDate(date)}</b>
              <span>
                In the file: {items.map(({ name }) => name).join(', ')} (
                {sizeOf(items)}).{' '}
                {there.length > 0
                  ? `In the planner: ${there.map(present).join(', ')}.`
                  : 'The files have another one for this day.'}
              </span>
            </div>
            <Segment
              label={`${fullDate(date)}, ${sizeOf(items)}`}
              options={WAYS}
              value={wayOf(add[key])}
              onChange={(next) => onChange({ [key]: next === 'add' })}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
