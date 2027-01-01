import { newTask } from '@/features/edit-task/index.ts';
import { useToday } from '@/shared/lib/index.ts';
import { Link } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

interface Props {
  isMain: boolean; // nothing else is offered to start today
  onStart: () => void;
  onLog: () => void;
}

// The ways to begin besides the plan: with a clock from this moment, by a template, or by
// hand afterwards. The first one takes the exercises of the last workout.
export default function StartButtons({ isMain, onStart, onLog }: Props) {
  const today = useToday();
  return (
    <div className="form-actions">
      <button
        type="button"
        className={isMain ? 'btn' : 'btn soft'}
        onClick={onStart}
      >
        Start without a plan
      </button>
      <Link className="btn soft" to={PATHS.workoutTemplates}>
        From template
      </Link>
      <details className="gym-more">
        <summary>More</summary>
        <button type="button" className="btn soft" onClick={onLog}>
          Log past workout
        </button>
        <button
          type="button"
          className="btn soft"
          onClick={() =>
            newTask(today, { title: 'Workout', dir: 'gym', training: {} })
          }
        >
          Plan a workout
        </button>
      </details>
    </div>
  );
}
