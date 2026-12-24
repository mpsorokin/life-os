// Деревья навыков. Навык выучен, когда закрыты все шаги, и открыт, когда выучены
// все навыки из requires.
import type { Planner, Skill, Task, Tree } from './types.ts';

export type SkillStatus = 'locked' | 'open' | 'started' | 'learned';

const allSkills = (planner: Planner) => planner.trees.flatMap((t) => t.skills);

export const findSkill = (planner: Planner, id: string) =>
  allSkills(planner).find((skill) => skill.id === id);

export const isLearned = (skill: Skill) =>
  skill.steps.length > 0 && skill.steps.every((step) => step.done);

// Чего не хватает, чтобы навык открылся
export const missingFor = (skill: Skill, skills: Skill[]) =>
  skills.filter((s) => skill.requires.includes(s.id) && !isLearned(s));

export function statusOf(skill: Skill, skills: Skill[]): SkillStatus {
  if (isLearned(skill)) return 'learned';
  if (skill.steps.some((step) => step.done)) return 'started';
  return missingFor(skill, skills).length > 0 ? 'locked' : 'open';
}

// Все навыки, которые прямо или косвенно растут из этого
export function descendantsOf(id: string, skills: Skill[]): Set<string> {
  const found = new Set<string>();
  const queue = [id];
  for (let current = queue.pop(); current; current = queue.pop())
    for (const skill of skills)
      if (skill.requires.includes(current) && !found.has(skill.id)) {
        found.add(skill.id);
        queue.push(skill.id);
      }
  return found;
}

const mapSkills = (
  planner: Planner,
  change: (skill: Skill) => Skill,
): Planner => ({
  ...planner,
  trees: planner.trees.map((tree) => ({
    ...tree,
    skills: tree.skills.map(change),
  })),
});

// Шаг и дела, которые на него ссылаются, закрываются вместе.
export const setStep = (
  planner: Planner,
  skillId: string,
  stepId: string,
  done: boolean,
): Planner => ({
  ...mapSkills(planner, (skill) =>
    skill.id === skillId
      ? {
          ...skill,
          steps: skill.steps.map((s) => (s.id === stepId ? { ...s, done } : s)),
        }
      : skill,
  ),
  tasks: planner.tasks.map((task) =>
    task.step?.skill === skillId && task.step.step === stepId
      ? { ...task, done }
      : task,
  ),
});

// Дело остаётся, даже если шага, на который оно ссылалось, больше нет.
function dropLostSteps(planner: Planner): Planner {
  const known = new Set(
    allSkills(planner).flatMap((s) => s.steps.map((x) => `${s.id}/${x.id}`)),
  );
  return {
    ...planner,
    tasks: planner.tasks.map((task) =>
      !task.step || known.has(`${task.step.skill}/${task.step.step}`)
        ? task
        : { ...task, step: undefined },
    ),
  };
}

export const saveTree = (planner: Planner, tree: Tree): Planner =>
  dropLostSteps({
    ...planner,
    trees: planner.trees.some((t) => t.id === tree.id)
      ? planner.trees.map((t) => (t.id === tree.id ? tree : t))
      : [...planner.trees, tree],
  });

export const removeTree = (planner: Planner, id: string): Planner =>
  dropLostSteps({
    ...planner,
    trees: planner.trees.filter((tree) => tree.id !== id),
  });

export const saveSkill = (
  planner: Planner,
  treeId: string,
  skill: Skill,
): Planner => {
  const tree = planner.trees.find((t) => t.id === treeId);
  if (!tree) return planner;
  const skills = tree.skills.some((s) => s.id === skill.id)
    ? tree.skills.map((s) => (s.id === skill.id ? skill : s))
    : [...tree.skills, skill];
  return saveTree(planner, { ...tree, skills });
};

// Навыки, которые росли из удалённого, переходят к его родителям.
export function removeSkill(
  planner: Planner,
  treeId: string,
  id: string,
): Planner {
  const tree = planner.trees.find((t) => t.id === treeId);
  const removed = tree?.skills.find((s) => s.id === id);
  if (!tree || !removed) return planner;
  const skills = tree.skills
    .filter((s) => s.id !== id)
    .map((s) =>
      s.requires.includes(id)
        ? {
            ...s,
            requires: [
              ...new Set([
                ...s.requires.filter((r) => r !== id),
                ...removed.requires,
              ]),
            ],
          }
        : s,
    );
  return saveTree(planner, { ...tree, skills });
}

const openIds = (planner: Planner) =>
  new Map(
    planner.trees.flatMap((tree) =>
      tree.skills
        .filter((s) => statusOf(s, tree.skills) !== 'locked')
        .map((s) => [s.id, s.name] as const),
    ),
  );

// Названия навыков, которые были закрыты до правки и открылись после
export function openedBetween(before: Planner, after: Planner): string[] {
  const was = openIds(before);
  const existed = new Set(allSkills(before).map((s) => s.id));
  return [...openIds(after)]
    .filter(([id]) => existed.has(id) && !was.has(id))
    .map(([, name]) => name);
}

export interface Unlock {
  skill: Skill;
  tree: Tree;
  opens: string[];
}

// Какие навыки будут выучены и что они откроют, если закрыть эти дела
export function unlocksBy(planner: Planner, tasks: Task[]): Unlock[] {
  const steps = tasks.flatMap((t) => (t.step && !t.done ? [t.step] : []));
  const after = steps.reduce(
    (p, { skill, step }) => setStep(p, skill, step, true),
    planner,
  );
  const opened = new Set(openedBetween(planner, after));
  return after.trees.flatMap((tree) =>
    tree.skills
      .filter((s) => steps.some((x) => x.skill === s.id) && isLearned(s))
      .map((skill) => ({
        skill,
        tree,
        opens: tree.skills
          .filter((s) => s.requires.includes(skill.id) && opened.has(s.name))
          .map((s) => s.name),
      })),
  );
}

export const startedSkills = (planner: Planner): string[] =>
  planner.trees
    .filter((tree) => tree.dir !== 'gym')
    .flatMap((tree) => tree.skills)
    .filter((s) => s.steps.some((x) => x.done) && !isLearned(s))
    .map((s) => s.name);
