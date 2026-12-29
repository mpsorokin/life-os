import type { Deadline } from '@/entities/planner/index.ts';

interface Props {
  due: Deadline | null;
  onChange: (due: Deadline | null) => void;
}

// By when it has to be done. It does not depend on the day it is planned for.
export function DueFields({ due, onChange }: Props) {
  return (
    <>
      <div className="form form-pair">
        <label>
          Finish by
          <input
            type="date"
            value={due?.date ?? ''}
            onChange={({ target: { value } }) =>
              onChange(value ? { date: value, time: due?.time ?? null } : null)
            }
          />
        </label>
        <label>
          By what time
          <input
            type="time"
            disabled={!due}
            value={due?.time ?? ''}
            onChange={({ target: { value } }) =>
              due && onChange({ ...due, time: value || null })
            }
          />
        </label>
      </div>
      {due && (
        <button
          type="button"
          className="link-button"
          onClick={() => onChange(null)}
        >
          No deadline
        </button>
      )}
    </>
  );
}
