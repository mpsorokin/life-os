// The Python course that comes with the app: a goal, its roadmap and the texts in
// public/library/engineering/python. The goal and the roadmap are put into every plan
// that lacks them, so their marks are stored like any others. That is why they cannot be
// deleted, only hidden: the settings take them off the screen and not out of the plan.
import { isRecord, isSame, storedValue } from '@/shared/lib/index.ts';
import type { Goal, Planner, Skill, Tree } from '../types.ts';

export interface CourseSettings {
  plan: boolean; // the goal and the roadmap are shown
  texts: boolean; // the texts are in the library and in the search
}

export const courseStore = storedValue<CourseSettings>('course', (raw) => ({
  plan: !isRecord(raw) || raw.plan !== false,
  texts: !isRecord(raw) || raw.texts !== false,
}));

/* The roadmap. The ids are stored in plans and do not change. */

const ID = 'python-ai';

type Info = Pick<Skill, 'name' | 'icon'> & { after: string[] };
const skill = (
  id: string,
  { after, ...info }: Info,
  note: string,
  steps: string[],
): Skill => ({
  ...info,
  id: `${ID}-${id}`,
  note,
  requires: after.map((other) => `${ID}-${other}`),
  steps: steps.map((text, i) => ({
    id: `${ID}-${id}-${i + 1}`,
    text,
    done: false,
  })),
});

const MODULES: [icon: Skill['icon'], name: string, topics: string[]][] = [
  [
    'braces',
    'Python and FastAPI',
    [
      '01. Python Core',
      '02. Advanced Python',
      '03. Async Python',
      '04. FastAPI',
      '05. Architecture',
    ],
  ],
  [
    'database',
    'Backend',
    [
      '06. SQLAlchemy',
      '07. Transactions',
      '08. Authentication',
      '09. Redis',
      '10. Testing and Docker',
    ],
  ],
  [
    'brain',
    'LLM',
    [
      '11. LLM Fundamentals',
      '12. LLM APIs',
      '13. Prompt Engineering',
      '14. Structured Output',
      '15. Streaming',
    ],
  ],
  [
    'layers',
    'RAG',
    [
      '16. Embeddings',
      '17. pgvector',
      '18. Document Ingestion',
      '19. Advanced Retrieval',
      '20. Evaluation',
    ],
  ],
  [
    'waypoints',
    'AI agents',
    [
      '21. Function Calling',
      '22. LangChain',
      '23. LangGraph',
      '24. Memory',
      '25. Human-in-the-loop',
    ],
  ],
  [
    'server',
    'Production AI',
    [
      '26. AI Security',
      '27. Reliability',
      '28. Observability',
      '29. Automated Evaluation',
      '30. Deployment',
    ],
  ],
];
// Modules to finish before each one. The others may go side by side.
const BEFORE = [[], [1], [1], [2, 3], [3], [4, 5]];

const modules = (
  level: 'i' | 'a',
  first: string[], // before the first module
  nameOf: (name: string) => string,
  textOf: (topic: string) => string,
  note: string,
) =>
  MODULES.map(([icon, name, topics], i) => {
    const before = (BEFORE[i] ?? []).map((module) => `${level}${module}`);
    const after = before.length > 0 ? before : first;
    return skill(
      `${level}${i + 1}`,
      { name: nameOf(name), icon, after },
      note,
      topics.map(textOf),
    );
  });

const COURSE_TREE: Tree = {
  id: ID,
  name: 'Python AI Engineer',
  dir: 'python',
  skills: [
    ...modules(
      'i',
      [],
      (name) => name,
      (topic) => topic,
      'Intermediate: five lessons of 60 minutes.',
    ),
    skill(
      'interview',
      { name: 'Intermediate interview', icon: 'mic', after: ['i6'] },
      'Weak topics are repeated, not the whole level.',
      [
        'Answer the 60 questions, 80% or more',
        'Get 70% or more in every module',
        'Show the working prototype',
        'Explain its architecture on my own',
      ],
    ),
    ...modules(
      'a',
      ['interview'],
      (name) => `${name}: advanced`,
      (topic) => `${topic}: advanced`,
      'Advanced: five lessons of 90 minutes.',
    ),
    skill(
      'project',
      { name: 'Commerce Copilot', icon: 'briefcase', after: ['a6'] },
      'The final project, without step-by-step instructions.',
      [
        'Design the architecture and choose the technologies',
        'Define the data model',
        'Design the RAG pipeline',
        'Build the AI agents and set the limits of the LLM',
        'Write the tests',
        'Run the evaluation',
        'Run the load tests',
        'Write the technical documentation',
        'Work out the running costs',
      ],
    ),
    skill(
      'defence',
      { name: 'Final interview', icon: 'target', after: ['project'] },
      'The defence of the project and a senior technical interview.',
      [
        'Present the project, 15 min',
        'Architecture review, 30 min',
        'Code review, 30 min',
        'Live coding, 45 min',
        'Troubleshooting, 30 min',
        'System design interview, 60 min',
        'Answer the final 100 questions',
      ],
    ),
  ],
};

const COURSE_GOAL: Goal = {
  id: ID,
  year: 2027,
  title: 'Become a Python AI engineer',
  why: 'See the whole system first, then go deep',
  color: '#3f7fb5',
  steps: [],
  progress: { kind: 'roadmap' },
  skills: COURSE_TREE.skills.map(({ id }) => id),
};

// Lessons, thirty topics on two levels
export interface CourseLesson {
  id: string; // of its step
  skill: string;
  topic: number; // 1…30
  title: string;
  level: 'intermediate' | 'advanced';
}

export const COURSE_MODULES = MODULES.map(([, name, topics]) => ({
  name,
  topics,
}));

export const COURSE_LESSONS: CourseLesson[] = (
  [
    ['i', 'intermediate'],
    ['a', 'advanced'],
  ] as const
).flatMap(([key, level]) =>
  MODULES.flatMap(([, , topics], module) =>
    topics.map((title, i) => ({
      id: `${ID}-${key}${module + 1}-${i + 1}`,
      skill: `${ID}-${key}${module + 1}`,
      topic: module * topics.length + i + 1,
      title,
      level,
    })),
  ),
);

// The skill between the levels and its steps
export const INTERVIEW = {
  skill: `${ID}-interview`,
  total: `${ID}-interview-1`,
  modules: `${ID}-interview-2`,
  prototype: `${ID}-interview-3`,
  architecture: `${ID}-interview-4`,
};
// Marked by the results of the interview and not by hand
export const isMarkedByInterview = (step: string) =>
  step === INTERVIEW.total || step === INTERVIEW.modules;

// What comes after the interview is closed until everything before it is done. Other
// skills only advise an order, and a step done early opens them.
const STRICT = new Set(
  COURSE_TREE.skills
    .map(({ id }) => id)
    .filter(
      (id) =>
        id !== INTERVIEW.skill &&
        !COURSE_LESSONS.some(
          (lesson) => lesson.skill === id && lesson.level === 'intermediate',
        ),
    ),
);
export const isStrict = (skill: string) => STRICT.has(skill);

// How long a step takes, where the course says it
const MINUTES = new Map<string, number>([
  ...COURSE_LESSONS.map(
    ({ id, level }) => [id, level === 'advanced' ? 90 : 60] as const,
  ),
  [INTERVIEW.total, 120],
  [INTERVIEW.modules, 120], // once 80% is there, the interview is for this one
  ...[15, 30, 30, 45, 30, 60, 210].map(
    (minutes, i) => [`${ID}-defence-${i + 1}`, minutes] as const,
  ),
]);
export const courseMinutes = (step: string) => MINUTES.get(step);

// The text to read for the goal, for a skill or for one step of it
const TEXTS: Record<string, string> = {
  [ID]: `${ID}-program`,
  ...Object.fromEntries(
    MODULES.flatMap((_, i) =>
      ['i', 'a'].map((level) => [
        `${ID}-${level}${i + 1}`,
        `${ID}-module-${i + 1}`,
      ]),
    ),
  ),
  [`${ID}-i1-1`]: `${ID}-01-python-core-intermediate`,
  [`${ID}-i1-2`]: `${ID}-02-advanced-python-intermediate`,
  [`${ID}-i1-3`]: `${ID}-03-async-intermediate`,
  [`${ID}-i1-4`]: `${ID}-04-fastapi-intermediate`,
  [`${ID}-i1-5`]: `${ID}-05-architecture-intermediate`,
  [`${ID}-i2-1`]: `${ID}-06-sqlalchemy-intermediate`,
  [`${ID}-i2-2`]: `${ID}-07-transactions-intermediate`,
  [`${ID}-i2-3`]: `${ID}-08-authentication-intermediate`,
  [`${ID}-i2-4`]: `${ID}-09-redis-intermediate`,
  [`${ID}-i2-5`]: `${ID}-10-testing-docker-intermediate`,
  [`${ID}-i3-1`]: `${ID}-11-llm-fundamentals-intermediate`,
  [`${ID}-i3-2`]: `${ID}-12-llm-apis-intermediate`,
  [`${ID}-a1-3`]: `${ID}-03-async-advanced`,
  [`${ID}-interview`]: `${ID}-intermediate-interview`,
  [`${ID}-project`]: `${ID}-final-project`,
  [`${ID}-defence`]: `${ID}-final-project`,
};
export const courseText = (id: string): string | undefined =>
  Object.hasOwn(TEXTS, id) ? TEXTS[id] : undefined;

// Follow the roadmap, listing shared texts at their first use. A standalone
// text in the same library folder has no place in this order.
const textIds = [
  ID,
  ...COURSE_TREE.skills.flatMap(({ id, steps }) => [
    id,
    ...steps.map((step) => step.id),
  ]),
]
  .map(courseText)
  .filter((text) => text !== undefined);
const TEXT_ORDER = new Map([...new Set(textIds)].map((text, i) => [text, i]));
export const courseTextOrder = (id: string) => TEXT_ORDER.get(id);
export const withoutCourseTexts = <T extends { id: string }>(docs: T[]) =>
  docs.filter(({ id }) => !TEXT_ORDER.has(id));

/* In the plan */

export const isCourse = (id: string | undefined) => id === ID;

const withOne = <T extends { id: string }>(list: T[], one: T) =>
  list.some(({ id }) => id === one.id) ? list : [...list, one];

export const withCourse = (planner: Planner): Planner => ({
  ...planner,
  goals: withOne(planner.goals, COURSE_GOAL),
  trees: withOne(planner.trees, COURSE_TREE),
});

// The skills of the course, their order and their steps are what the advanced level goes
// by, so they stay. Names, notes and steps of the user's own are free.
const OWN = new Map(COURSE_TREE.skills.map((one) => [one.id, one]));
const OWN_STEPS = new Set(
  COURSE_TREE.skills.flatMap(({ steps }) => steps.map(({ id }) => id)),
);
export const isCourseSkill = (id: string | undefined) =>
  id !== undefined && OWN.has(id);
export const isCourseStep = (id: string) => OWN_STEPS.has(id);

function wholeSkill(skill: Skill): Skill {
  const own = OWN.get(skill.id);
  if (!own) return skill;
  const isMissing = own.steps.some(
    ({ id }) => !skill.steps.some((step) => step.id === id),
  );
  if (!isMissing && isSame(skill.requires, own.requires)) return skill;
  return {
    ...skill,
    requires: own.requires,
    steps: isMissing
      ? [
          ...own.steps.map(
            (step) => skill.steps.find(({ id }) => id === step.id) ?? step,
          ),
          ...skill.steps.filter(({ id }) => !isCourseStep(id)),
        ]
      : skill.steps,
  };
}

function wholeTree(tree: Tree): Tree {
  const skills = tree.skills.map(wholeSkill);
  const isMissing = COURSE_TREE.skills.some(
    ({ id }) => !skills.some((skill) => skill.id === id),
  );
  if (isMissing)
    return {
      ...tree,
      skills: [
        ...COURSE_TREE.skills.map(
          (own) => skills.find(({ id }) => id === own.id) ?? own,
        ),
        ...skills.filter(({ id }) => !isCourseSkill(id)),
      ],
    };
  return skills.every((one, i) => one === tree.skills[i])
    ? tree
    : { ...tree, skills };
}

// Puts back what the course has lost. The same plan if it is whole.
export function withWholeCourse(planner: Planner): Planner {
  const trees = planner.trees.map((tree) =>
    isCourse(tree.id) ? wholeTree(tree) : tree,
  );
  return trees.every((tree, i) => tree === planner.trees[i])
    ? planner
    : { ...planner, trees };
}

// The course used to stand under Frontend. Its tasks go to the area of their own too.
export const withPythonArea = (planner: Planner): Planner => ({
  ...planner,
  trees: planner.trees.map((tree) =>
    isCourse(tree.id) && tree.dir === 'front'
      ? { ...tree, dir: 'python' }
      : tree,
  ),
  tasks: planner.tasks.map((task) =>
    task.dir === 'front' && task.step?.skill.startsWith(`${ID}-`)
      ? { ...task, dir: 'python' }
      : task,
  ),
});

// Only the goal leaves the view. The roadmap stays in it, because goals of the user may
// count on its skills: the lists leave it out by shownTrees.
// Made once for a plan, so that the pages get the same object until it changes.
const views = new WeakMap<Planner, Planner>();
export function withoutCourse(planner: Planner): Planner {
  let view = views.get(planner);
  if (!view) {
    view = {
      ...planner,
      goals: planner.goals.filter(({ id }) => !isCourse(id)),
    };
    views.set(planner, view);
  }
  return view;
}

// The roadmaps to list and to choose from. The goal of the course cannot be deleted, so
// where it is missing the course is hidden.
export const shownTrees = ({ trees, goals }: Planner): Tree[] =>
  goals.some(({ id }) => isCourse(id))
    ? trees
    : trees.filter(({ id }) => !isCourse(id));
