// Tree layout from the prototype. A tier is the longest chain of requirements
// below a skill. A parent is centred over the skills it is the main one for.
import type { Skill } from '@/entities/planner/index.ts';

const STEP_X = 162;
const STEP_Y = 153;
export const NODE_WIDTH = 162;
const LABEL_HEIGHT = 124;

export interface TreeLayout {
  width: number;
  height: number;
  at: (id: string) => { x: number; y: number }; // centre on x, top on y
}

export function layoutTree(skills: Skill[]): TreeLayout {
  const byId = new Map(skills.map((s) => [s.id, s]));
  const tiers = new Map<string, number>();

  const tierOf = (skill: Skill, path: Set<string>): number => {
    const known = tiers.get(skill.id);
    if (known !== undefined) return known;
    if (path.has(skill.id)) return -1; // guards against a cycle in the data
    const inner = new Set(path).add(skill.id);
    const above = skill.requires.flatMap((id) => {
      const parent = byId.get(id);
      return parent ? [tierOf(parent, inner)] : [];
    });
    const tier = Math.max(-1, ...above) + 1;
    tiers.set(skill.id, tier);
    return tier;
  };
  for (const skill of skills) tierOf(skill, new Set());

  const tier = (id: string) => tiers.get(id) ?? 0;
  const mainParent = (skill: Skill) =>
    skill.requires.find(
      (id) => byId.has(id) && tier(id) === tier(skill.id) - 1,
    );

  const columns = new Map<string, number>();
  let next = 0;
  const place = (skill: Skill): number => {
    const children = skills
      .filter((s) => mainParent(s) === skill.id)
      .map((child) => place(child));
    const first = children[0];
    const last = children.at(-1);
    const column =
      first === undefined || last === undefined ? next++ : (first + last) / 2;
    columns.set(skill.id, column);
    return column;
  };
  for (const skill of skills) if (!mainParent(skill)) place(skill);

  return {
    width: Math.max(1, next) * STEP_X,
    height: Math.max(0, ...tiers.values()) * STEP_Y + LABEL_HEIGHT,
    at: (id) => ({
      x: (columns.get(id) ?? 0) * STEP_X + NODE_WIDTH / 2,
      y: tier(id) * STEP_Y,
    }),
  };
}
