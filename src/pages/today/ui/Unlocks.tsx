import { Link } from 'react-router';
import {
  DIRECTIONS,
  skillName,
  unlocksOn,
  type Planner,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { color } from './color.ts';

interface Props {
  planner: Planner;
  day: string;
  isToday: boolean;
}

export default function Unlocks({ planner, day, isToday }: Props) {
  const unlocks = unlocksOn(planner, day);
  return (
    <section className="card">
      <h2>{isToday ? 'Сегодня может открыться' : 'Может открыться'}</h2>
      {unlocks.length === 0 && (
        <p className="muted">
          Здесь видно, какие навыки откроются, если закрыть дела этого дня.
        </p>
      )}
      <ul className="unlocks">
        {unlocks.map(({ skill, opens }) => (
          <li
            key={skill.id}
            className="tinted"
            style={color(DIRECTIONS[skill.dir].color)}
          >
            <span
              className="unlock-skill"
              role="img"
              aria-label={skillName(skill.id)}
            >
              <Icon name={skill.icon} />
            </span>
            <Icon name="arrow-right" />
            <p>
              {opens.length > 0 ? (
                opens.map((name) => <b key={name}>{name}</b>)
              ) : (
                <b>{skillName(skill.id)} будет выучен</b>
              )}
            </p>
          </li>
        ))}
      </ul>
      <Link className="more" to="/tree">
        <Icon name="network" />
        Дерево навыков
      </Link>
    </section>
  );
}
