import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  isTemplateLost,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { Dialog, Icon } from '@/shared/ui/index.ts';
import { startTask } from '../model.ts';

interface Props {
  planner: Planner;
  task: Task;
  isLink?: boolean; // looks like the link at the bottom of a card
}

// Starts a planned workout and opens it. If its template was deleted, asks first what to
// take instead.
export function StartTraining({ planner, task, isLink }: Props) {
  const navigate = useNavigate();
  const [asks, setAsks] = useState(false);
  const [instead, setInstead] = useState('');
  const templates = planner.workoutTemplates.filter((t) => !t.archived);
  const start = (template?: string | null) => {
    setAsks(false);
    const path = startTask(task.id, template);
    if (path) void navigate(path);
  };
  return (
    <>
      <button
        type="button"
        className={isLink ? 'add' : 'btn'}
        onClick={() =>
          isTemplateLost(planner, task) ? setAsks(true) : start()
        }
      >
        {isLink && <Icon name="play" />}
        Start planned workout
      </button>
      {asks && (
        <Dialog title="Its template was deleted" onClose={() => setAsks(false)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              start(instead || null);
            }}
          >
            <p className="muted">
              “{task.title}” was planned by a template that is not there any
              more. The plan stays as it is.
            </p>
            <label>
              Start with
              <select
                data-autofocus
                value={instead}
                onChange={(event) => setInstead(event.target.value)}
              >
                <option value="">The exercises of the last workout</option>
                {templates.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              <button type="submit" className="btn">
                Start
              </button>
              <button
                type="button"
                className="btn soft"
                onClick={() => setAsks(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
