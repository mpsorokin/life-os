import { useEffect, useRef, type CSSProperties } from 'react';
import {
  isLearned,
  statusOf,
  type Skill,
  type SkillStatus,
} from '@/entities/planner/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { layoutTree, NODE_WIDTH } from '../model/layoutTree.ts';

interface Props {
  skills: Skill[];
  selected: string | undefined;
  onSelect: (id: string) => void;
}

const STATUS: Record<SkillStatus, string> = {
  locked: 'пока закрыт',
  open: 'можно начинать',
  started: 'в процессе',
  learned: 'выучен',
};

const CIRCLE = 68;
const TURN = 24; // the height at which the line turns towards the skill
const RADIUS = 16;

// A line down from the skill, sideways and to what it opens
function linePath(
  a: { x: number; y: number },
  b: { x: number; y: number },
): string {
  const start = a.y + CIRCLE / 2;
  if (a.x === b.x) return `M${a.x} ${start}V${b.y}`;
  const turn = b.y - TURN;
  const side = b.x > a.x ? 1 : -1;
  const r = Math.min(RADIUS, Math.abs(b.x - a.x));
  return `M${a.x} ${start}V${turn}H${b.x - side * r}Q${b.x} ${turn} ${b.x} ${turn + r}V${b.y}`;
}

export default function TreeMap({ skills, selected, onSelect }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const { width, height, at } = layoutTree(skills);

  // Keep the selected skill in view: on a phone the tree is wider than the screen.
  useEffect(() => {
    const node = scroller.current?.querySelector<HTMLElement>(
      '[aria-pressed="true"]',
    );
    if (!scroller.current || !node) return;
    scroller.current.scrollLeft =
      node.offsetLeft + node.offsetWidth / 2 - scroller.current.clientWidth / 2;
  }, [selected]);

  return (
    <div className="tree-scroll" ref={scroller}>
      <div className="tree-map" style={{ width, height }}>
        <svg width={width} height={height} aria-hidden="true">
          {skills.flatMap((skill) =>
            skills
              .filter((parent) => skill.requires.includes(parent.id))
              .map((parent) => (
                <path
                  key={`${parent.id}/${skill.id}`}
                  d={linePath(at(parent.id), at(skill.id))}
                  data-lit={isLearned(parent) || undefined}
                />
              )),
          )}
        </svg>
        {skills.map((skill) => {
          const status = statusOf(skill, skills);
          const done = skill.steps.filter((step) => step.done).length;
          const { x, y } = at(skill.id);
          return (
            <button
              type="button"
              key={skill.id}
              className="skill-node"
              data-status={status}
              aria-pressed={skill.id === selected}
              aria-label={`${skill.name}, ${STATUS[status]}, шаги: ${done} из ${skill.steps.length}`}
              style={
                {
                  left: x - NODE_WIDTH / 2,
                  top: y,
                  width: NODE_WIDTH,
                  '--p': `${(done / Math.max(1, skill.steps.length)) * 100}%`,
                } as CSSProperties
              }
              onClick={() => onSelect(skill.id)}
            >
              <i>
                <Icon
                  name={
                    status === 'learned'
                      ? 'check'
                      : status === 'locked'
                        ? 'lock'
                        : skill.icon
                  }
                />
              </i>
              <span>{skill.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
