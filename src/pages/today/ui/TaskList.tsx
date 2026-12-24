import { DIRECTIONS, skillName, type Task } from '@/entities/planner/index.ts';
import CheckButton from './CheckButton.tsx';
import { color } from './color.ts';

interface Props {
  tasks: Task[];
  onToggle: (id: string) => void;
}

export default function TaskList({ tasks, onToggle }: Props) {
  return (
    <section className="card">
      <div className="card-top">
        <h2>Дела</h2>
        <span>
          {tasks.filter((t) => t.done).length} из {tasks.length}
        </span>
      </div>
      {tasks.length === 0 && <p className="muted">На этот день дел нет.</p>}
      <ul className="tasks">
        {tasks.map((task) => (
          <li
            key={task.id}
            className="tinted"
            style={color(DIRECTIONS[task.dir].color)}
            data-done={task.done || undefined}
          >
            <CheckButton
              checked={task.done}
              label={task.title}
              onToggle={() => onToggle(task.id)}
            />
            <div>
              <b>{task.title}</b>
              <span>
                <i className="dot" />
                {[
                  task.time,
                  task.step
                    ? skillName(task.step.skill)
                    : DIRECTIONS[task.dir].name,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
