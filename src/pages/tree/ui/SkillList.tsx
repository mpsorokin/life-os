import { useState, type ReactNode } from 'react';
import {
  loopOf,
  missingFor,
  statusOf,
  type Skill,
} from '@/entities/planner/index.ts';
import { counted } from '@/shared/lib/index.ts';
import { Icon, shareStyle } from '@/shared/ui/index.ts';
import { STATUS } from '../model/labels.ts';
import { layoutTree } from '../model/layoutTree.ts';

interface Props {
  skills: Skill[];
  selected: string | undefined;
  onSelect: (id: string) => void;
  children: ReactNode; // the selected skill, under its row
}

const names = (skills: Skill[]) => skills.map(({ name }) => name).join(', ');

// The stages of a roadmap one after another: a skill stands below all it needs
export default function SkillList(props: Props) {
  const { skills, selected, onSelect } = props;
  const [withLinks, setWithLinks] = useState(false);
  const { at } = layoutTree(skills);
  const stages = [...skills].sort(
    (a, b) => at(a.id).y - at(b.id).y || at(a.id).x - at(b.id).x,
  );
  return (
    <>
      <button
        type="button"
        className="btn soft"
        aria-pressed={withLinks}
        onClick={() => setWithLinks(!withLinks)}
      >
        {withLinks ? 'Hide dependencies' : 'Show dependencies'}
      </button>
      <ol className="skill-list">
        {stages.map((skill) => {
          const status = statusOf(skill, skills);
          const done = skill.steps.filter((step) => step.done).length;
          const before = skills.filter(({ id }) => skill.requires.includes(id));
          const after = skills.filter(({ requires }) =>
            requires.includes(skill.id),
          );
          const loop = loopOf(skill, skills);
          return (
            <li key={skill.id}>
              <button
                type="button"
                data-status={status}
                aria-pressed={skill.id === selected}
                aria-label={`${skill.name}, ${STATUS[status]}, steps: ${done} of ${skill.steps.length}`}
                style={shareStyle(done / Math.max(1, skill.steps.length))}
                onClick={() => onSelect(skill.id)}
              >
                <Icon
                  name={
                    status === 'learned'
                      ? 'check'
                      : status === 'locked'
                        ? 'lock'
                        : skill.icon
                  }
                />
                <span>
                  <b>{skill.name}</b>
                  {status === 'locked' && !withLinks
                    ? `First: ${names(missingFor(skill, skills))}`
                    : `${done} of ${counted(skill.steps.length, 'step')}, ${STATUS[status]}`}
                </span>
              </button>
              {withLinks && (before.length > 0 || after.length > 0) && (
                <p>
                  {before.length > 0 && `After: ${names(before)}. `}
                  {after.length > 0 && `Opens: ${names(after)}.`}
                </p>
              )}
              {loop.length > 0 && (
                <p>These wait for each other: {names(loop)}.</p>
              )}
              {skill.id === selected && props.children}
            </li>
          );
        })}
      </ol>
    </>
  );
}
