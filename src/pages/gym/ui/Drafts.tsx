import { Link } from 'react-router';
import { workoutTitle, type Workout } from '@/entities/planner/index.ts';
import { shortDate } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { sizeLabel } from '../model/journal.ts';

interface Props {
  drafts: Workout[];
  isMain: boolean; // going on is the main thing to do on the page
  linkTo: (id: string) => string;
  onDelete: (workout: Workout) => void;
}

// Unfinished workouts apart from the open one
export default function Drafts({ drafts, isMain, linkTo, onDelete }: Props) {
  return (
    <section className="card gym-drafts" aria-label="Unfinished workouts">
      <h2>{drafts.length === 1 ? 'Unfinished workout' : 'Unfinished'}</h2>
      <ul>
        {drafts.map((workout, i) => {
          const name = `${workoutTitle(workout)}, ${shortDate(workout.date)}`;
          return (
            <li key={workout.id}>
              <div>
                <b>{name}</b>
                <span>{sizeLabel(workout)}</span>
              </div>
              <Link
                className={isMain && i === 0 ? 'btn' : 'btn soft'}
                aria-label={`Resume: ${name}`}
                to={linkTo(workout.id)}
              >
                Resume
              </Link>
              <button
                type="button"
                className="icon-button"
                aria-label={`Delete: ${name}`}
                onClick={() => onDelete(workout)}
              >
                <Icon name="x" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
