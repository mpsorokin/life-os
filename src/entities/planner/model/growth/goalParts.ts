// What a goal is made of: its own steps and the steps of the skills it needs.
// A skill is only linked, so one result shows in every goal that needs it.
import { isCourse } from './course.ts';
import { lockedBy, statusOf, type SkillStatus } from './skills.ts';
import type { StepLink } from '../tasks/steps.ts';
import type { Direction, Goal, Planner, Skill, Tree } from '../types.ts';

export interface GoalPart {
  key: string; // “owner/step”
  link: StepLink;
  text: string;
  done: boolean;
  optional: boolean;
  month: number | null;
  dir: Direction;
  of: string | null; // the name of the skill
  waits: string[]; // skills to learn first, it cannot be started without them
}

export interface LinkedSkill {
  tree: Tree;
  skill: Skill;
  status: SkillStatus;
  waits: Skill[];
}

export const linkedSkills = (planner: Planner, goal: Goal): LinkedSkill[] =>
  planner.trees.flatMap((tree) =>
    tree.skills
      .filter(({ id }) => goal.skills?.includes(id))
      .map((skill) => {
        const status = statusOf(skill, tree.skills);
        return {
          tree,
          skill,
          status,
          waits: status === 'locked' ? lockedBy(skill, tree.skills) : [],
        };
      }),
  );

export const ownParts = (goal: Goal): GoalPart[] =>
  goal.steps.map(({ id, text, done, optional = false, month }) => ({
    key: `${goal.id}/${id}`,
    link: { kind: 'goal', owner: goal.id, step: id },
    text,
    done,
    optional,
    month,
    dir: 'life',
    of: null,
    waits: [],
  }));

export const skillParts = (planner: Planner, goal: Goal): GoalPart[] =>
  linkedSkills(planner, goal).flatMap(({ tree, skill, waits }) =>
    skill.steps.map(({ id, text, done }) => ({
      key: `${skill.id}/${id}`,
      link: { kind: 'skill' as const, owner: skill.id, step: id },
      text,
      done,
      optional: false,
      month: null,
      dir: tree.dir,
      of: skill.name,
      waits: waits.map(({ name }) => name),
    })),
  );

export const goalParts = (planner: Planner, goal: Goal): GoalPart[] => [
  ...ownParts(goal),
  ...skillParts(planner, goal),
];

// The steps that being ready depends on
export const countedParts = (planner: Planner, goal: Goal): GoalPart[] =>
  goal.progress?.kind === 'roadmap'
    ? skillParts(planner, goal)
    : ownParts(goal).filter(({ optional }) => !optional);

// Open steps in the order to take them: what the goal is counted by goes first,
// then the earlier month, a started skill before a new one, optional ones last. The
// course keeps its own order, whatever was started early.
function openParts(planner: Planner, goal: Goal): GoalPart[] {
  const started = new Set(
    linkedSkills(planner, goal).flatMap(({ skill, status }) =>
      status === 'started' ? skill.id : [],
    ),
  );
  const own = ownParts(goal).sort(
    (a, b) =>
      Number(a.optional) - Number(b.optional) ||
      (a.month ?? 13) - (b.month ?? 13),
  );
  const skills = skillParts(planner, goal);
  if (!isCourse(goal.id))
    skills.sort(
      (a, b) =>
        Number(started.has(b.link.owner)) - Number(started.has(a.link.owner)),
    );
  return (
    goal.progress?.kind === 'roadmap'
      ? [...skills, ...own]
      : [...own, ...skills]
  ).filter(({ done }) => !done);
}

// The step to take now. If all that is left waits for something, the first of
// those: its `waits` says what for.
export function nextPart(planner: Planner, goal: Goal): GoalPart | null {
  const open = openParts(planner, goal);
  return open.find(({ waits }) => waits.length === 0) ?? open[0] ?? null;
}

// What the goal points to and what is no longer there
export function lostSources(planner: Planner, goal: Goal): string[] {
  const { progress } = goal;
  const skills = new Set(
    planner.trees.flatMap((tree) => tree.skills.map(({ id }) => id)),
  );
  const projects = new Set(planner.projects.map(({ id }) => id));
  return [
    ...(goal.skills ?? []).filter((id) => !skills.has(id)).map(() => 'skill'),
    ...(goal.projects ?? [])
      .filter((id) => !projects.has(id))
      .map(() => 'project'),
    ...(progress?.kind === 'frequency' &&
    progress.source === 'habit' &&
    !planner.habits.some(({ id }) => id === progress.habit)
      ? ['habit']
      : []),
  ];
}

// The same for a whole roadmap: as if a goal needed all of its skills
export const nextInTree = (planner: Planner, tree: Tree): GoalPart | null =>
  nextPart(planner, {
    id: tree.id,
    year: 0,
    title: tree.name,
    why: '',
    color: '',
    steps: [],
    skills: tree.skills.map(({ id }) => id),
    progress: { kind: 'roadmap' },
  });
