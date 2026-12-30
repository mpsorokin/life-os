// Skill trees. A skill is learned when all its steps are done, and open when all
// skills in `requires` are learned.
import { upsert } from '@/shared/lib/index.ts';
import { isStrict } from './course.ts';
import { withDone } from '../tasks/done.ts';
import type { Planner, Skill, Task, Tree } from '../types.ts';

export type SkillStatus = 'locked' | 'open' | 'started' | 'learned';

const allSkills = (planner: Planner) => planner.trees.flatMap((t) => t.skills);

export const findSkill = (planner: Planner, id: string) =>
  allSkills(planner).find((skill) => skill.id === id);

export const isLearned = (skill: Skill) =>
  skill.steps.length > 0 && skill.steps.every((step) => step.done);

// What is still missing for the skill to open
export const missingFor = (skill: Skill, skills: Skill[]) =>
  skills.filter((s) => skill.requires.includes(s.id) && !isLearned(s));

// What to learn now for the skill to open. For a strict one everything below it counts,
// and of that only what can be started is named.
export function lockedBy(skill: Skill, skills: Skill[]): Skill[] {
  const missing = missingFor(skill, skills);
  if (!isStrict(skill.id)) return missing;
  const below = new Set<Skill>();
  const queue = [skill];
  for (let next = queue.pop(); next; next = queue.pop())
    for (const other of skills)
      if (next.requires.includes(other.id) && !below.has(other)) {
        below.add(other);
        queue.push(other);
      }
  const first = skills.filter(
    (other) =>
      below.has(other) &&
      !isLearned(other) &&
      missingFor(other, skills).length === 0,
  );
  return first.length > 0 ? first : missing;
}

export function statusOf(skill: Skill, skills: Skill[]): SkillStatus {
  if (isLearned(skill)) return 'learned';
  if (isStrict(skill.id) && lockedBy(skill, skills).length > 0) return 'locked';
  if (skill.steps.some((step) => step.done)) return 'started';
  return missingFor(skill, skills).length > 0 ? 'locked' : 'open';
}

// All skills that grow from this one, directly or not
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

// Skills that wait for each other, the given one among them. The editor does not
// allow it, but a file may bring it.
export function loopOf(skill: Skill, skills: Skill[]): Skill[] {
  const below = descendantsOf(skill.id, skills);
  return below.has(skill.id)
    ? skills.filter(
        ({ id }) => below.has(id) && descendantsOf(id, skills).has(skill.id),
      )
    : [];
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

// A strict skill whose time has not come
export function isShut(planner: Planner, skillId: string): boolean {
  if (!isStrict(skillId)) return false;
  const tree = planner.trees.find(({ skills }) =>
    skills.some(({ id }) => id === skillId),
  );
  const skill = tree?.skills.find(({ id }) => id === skillId);
  return !!tree && !!skill && lockedBy(skill, tree.skills).length > 0;
}

// A step and the tasks that point to it are closed together. A step of a skill that is
// shut stays open, even if its task is done.
export const setStep = (
  planner: Planner,
  skillId: string,
  stepId: string,
  done: boolean,
): Planner => ({
  ...mapSkills(planner, (skill) =>
    skill.id === skillId && !(done && isShut(planner, skillId))
      ? {
          ...skill,
          steps: skill.steps.map((s) => (s.id === stepId ? { ...s, done } : s)),
        }
      : skill,
  ),
  tasks: planner.tasks.map((task) =>
    task.step?.skill === skillId && task.step.step === stepId
      ? withDone(task, done)
      : task,
  ),
});

// A task stays even if the step it pointed to is gone.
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
  dropLostSteps({ ...planner, trees: upsert(planner.trees, tree) });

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
  return tree
    ? saveTree(planner, { ...tree, skills: upsert(tree.skills, skill) })
    : planner;
};

// Skills that grew from the removed one move to its parents.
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

const isBegun = (planner: Planner, id: string) =>
  findSkill(planner, id)?.steps.some(({ done }) => done);

const openIds = (planner: Planner) =>
  new Map(
    planner.trees.flatMap((tree) =>
      tree.skills
        .filter((s) => statusOf(s, tree.skills) !== 'locked')
        .map((s) => [s.id, s.name] as const),
    ),
  );

// Names of skills that were locked before the change and are open after it. One that has
// a step done needs no announcement: that step is what opened it.
export function openedBetween(before: Planner, after: Planner): string[] {
  const was = openIds(before);
  const existed = new Set(allSkills(before).map((s) => s.id));
  return [...openIds(after)]
    .filter(([id]) => existed.has(id) && !was.has(id) && !isBegun(after, id))
    .map(([, name]) => name);
}

export interface Unlock {
  skill: Skill;
  tree: Tree;
  opens: string[];
}

// Which skills these tasks would complete, and what those would open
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
