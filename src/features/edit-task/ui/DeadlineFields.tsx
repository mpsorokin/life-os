import type { Deadline } from '@/entities/planner/index.ts';

interface Props {
  due: Deadline | undefined;
  onChange: (due: Deadline | undefined) => void;
}

// By when a task has to be done. It does not depend on the day it is planned for.
export default function DeadlineFields({ due, onChange }: Props) {
  return (
    <div className="form-pair">
      <label>
        Deadline, if any
        <input
          type="date"
          value={due?.date ?? ''}
          onChange={({ target: { value } }) =>
            onChange(
              value ? { date: value, time: due?.time ?? null } : undefined,
            )
          }
        />
      </label>
      <label>
        By what time
        <input
          type="time"
          disabled={!due}
          value={due?.time ?? ''}
          onChange={(event) =>
            due && onChange({ ...due, time: event.target.value || null })
          }
        />
      </label>
    </div>
  );
}
