import { Link } from 'react-router';
import { PATHS } from '@/shared/config/index.ts';

interface Props {
  isMain: boolean; // nothing else is offered to start today
  onStart: () => void;
  onLog: () => void;
}

// The ways to begin: with a clock from this moment, by a template, or by hand afterwards
export default function StartButtons({ isMain, onStart, onLog }: Props) {
  return (
    <div className="form-actions">
      <button
        type="button"
        className={isMain ? 'btn' : 'btn soft'}
        onClick={onStart}
      >
        Start now
      </button>
      <Link className="btn soft" to={PATHS.workoutTemplates}>
        From template
      </Link>
      <button type="button" className="btn soft" onClick={onLog}>
        Log past workout
      </button>
    </div>
  );
}
