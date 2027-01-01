import {
  addReadyProgram,
  changeWithUndo,
  nameKey,
  READY_PROGRAMS,
  type Planner,
} from '@/entities/planner/index.ts';
import { counted, uid } from '@/shared/lib/index.ts';
import { Fold, Icon } from '@/shared/ui/index.ts';

// Programs to begin with. An added one is an ordinary template from then on.
export default function ReadyPrograms({ planner }: { planner: Planner }) {
  const names = new Set(
    planner.workoutTemplates.map(({ name }) => nameKey(name)),
  );
  return (
    <Fold
      open
      title={`Ready programs, ${READY_PROGRAMS.length}`}
      className="tile-archive"
    >
      {() => (
        <ul className="tile-grid">
          {READY_PROGRAMS.map((program) => {
            const { name, about, items } = program;
            const isAdded = names.has(nameKey(name));
            const sets = items.reduce((sum, [, count]) => sum + count, 0);
            return (
              <li className="card tile" key={name}>
                <div>
                  <span className="tile-symbol">
                    <Icon name="dumbbell" />
                  </span>
                  <h3>{name}</h3>
                  <p className="muted">
                    {about}. {counted(items.length, 'exercise')},{' '}
                    {counted(sets, 'set')}
                  </p>
                </div>
                <div className="form-actions tile-foot">
                  <button
                    type="button"
                    className="btn soft"
                    disabled={isAdded}
                    aria-label={
                      isAdded ? `${name} is in your templates` : `Add: ${name}`
                    }
                    onClick={() =>
                      changeWithUndo(
                        (p) => addReadyProgram(p, program, uid),
                        `${name} added to your templates`,
                      )
                    }
                  >
                    {isAdded ? 'In your templates' : 'Add to my templates'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Fold>
  );
}
