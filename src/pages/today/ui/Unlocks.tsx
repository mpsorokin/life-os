import { Link } from 'react-router';
import {
  DIRECTIONS,
  unlocksBy,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import { PATHS } from '@/shared/config/index.ts';
import { color, Icon } from '@/shared/ui/index.ts';

interface Props {
  planner: Planner;
  tasks: Task[];
}

export default function Unlocks({ planner, tasks }: Props) {
  const unlocks = unlocksBy(planner, tasks);
  return (
    <section className="card">
      <h2>Next steps</h2>
      {unlocks.length === 0 && (
        <p className="muted">
          Plan the last step of any skill to see here what comes next.
        </p>
      )}
      <ul className="unlocks">
        {unlocks.map(({ skill, tree, opens }) => (
          <li
            key={skill.id}
            className="tinted"
            style={color(DIRECTIONS[tree.dir].color)}
          >
            <span className="unlock-skill" role="img" aria-label={skill.name}>
              <Icon name={skill.icon} />
            </span>
            <Icon name="arrow-right" />
            <p>
              {opens.length > 0 ? (
                opens.map((name) => <b key={name}>{name}</b>)
              ) : (
                <b>{skill.name} will be learned</b>
              )}
            </p>
          </li>
        ))}
      </ul>
      <Link className="add" to={PATHS.roadmaps}>
        <Icon name="network" />
        Pick a step in the roadmaps
      </Link>
    </section>
  );
}
