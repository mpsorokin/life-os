import { describe, expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { planText, readPlanner } from '../data/migrate.ts';
import { addDays } from '@/shared/lib/index.ts';
import {
  COURSE_LESSONS,
  courseMinutes,
  INTERVIEW,
  isCourse,
  shownTrees,
  withoutCourse,
} from './course.ts';
import {
  advancedConditions,
  answerQuestion,
  courseDays,
  courseMeasures,
  dueReviews,
  finishInterview,
  healCourse,
  lastInterview,
  lessonsOf,
  nextLesson,
  nextReview,
  openInterview,
  planCourse,
  QUESTION_TOPICS,
  removeInterview,
  reviewLesson,
  scoreOf,
  setLessonPart,
  startInterview,
  syncCourse,
  weakTopics,
  type CoursePlan,
} from './courseProgress.ts';
import { nextPart, skillParts } from './goalParts.ts';
import {
  findSkill,
  removeSkill,
  saveSkill,
  setStep,
  statusOf,
} from './skills.ts';
import { toggleTask } from '../planner.ts';
import type { Grade, Planner } from '../types.ts';

const TODAY = '2026-12-30';
const planner = cleanStart(examplePlanner(TODAY), TODAY);
const FIRST = 'python-ai-i1-1';
const FIRST_ADVANCED = 'python-ai-a1-1';

const change = (before: Planner, make: (p: Planner) => Planner, day = TODAY) =>
  syncCourse(before, make(before), day);
const stepOf = (plan: Planner, id: string) =>
  plan.trees
    .flatMap(({ skills }) => skills)
    .flatMap(({ steps }) => steps)
    .find((step) => step.id === id);
const both = (plan: Planner, id: string, day = TODAY) =>
  setLessonPart(setLessonPart(plan, id, 'theory', day), id, 'practice', day);
const finished = (plan: Planner, level: string, day = TODAY) =>
  COURSE_LESSONS.filter((one) => one.level === level).reduce(
    (next, { id }) => both(next, id, day),
    plan,
  );
const interviewed = (
  plan: Planner,
  gradeOf: (question: number) => Grade | null,
  id = 'try',
) =>
  change(plan, (p) =>
    finishInterview(
      QUESTION_TOPICS.reduce(
        (next, _, i) => {
          const grade = gradeOf(i + 1);
          return grade ? answerQuestion(next, id, i + 1, grade) : next;
        },
        startInterview(p, id, TODAY),
      ),
      id,
      TODAY,
    ),
  );
// Everything that opens the advanced level
const opened = [INTERVIEW.prototype, INTERVIEW.architecture].reduce(
  (plan, id) => change(plan, (p) => setStep(p, INTERVIEW.skill, id, true)),
  interviewed(finished(planner, 'intermediate'), () => 'yes'),
);

describe('a lesson', () => {
  it('is done in the roadmap once its theory and its practice are', () => {
    const half = setLessonPart(planner, FIRST, 'theory', '2026-12-29');
    expect(stepOf(half, FIRST)?.done).toBe(false);
    const whole = setLessonPart(half, FIRST, 'practice', TODAY);
    expect(stepOf(whole, FIRST)?.done).toBe(true);
    const back = setLessonPart(whole, FIRST, 'practice', null);
    expect(stepOf(back, FIRST)?.done).toBe(false);
    expect(back.lessons[0]?.theory).toBe('2026-12-29');
  });

  it('gets its days from a step that was ticked in the roadmap', () => {
    const half = setLessonPart(planner, FIRST, 'theory', '2026-12-20');
    const done = change(half, (p) => setStep(p, 'python-ai-i1', FIRST, true));
    expect(done.lessons).toEqual([
      { id: FIRST, theory: '2026-12-20', practice: TODAY },
    ]);
    const undone = change(done, (p) =>
      setStep(p, 'python-ai-i1', FIRST, false),
    );
    expect(undone.lessons[0]?.theory).toBeUndefined();
    expect(undone.lessons[0]?.practice).toBeUndefined();
  });

  it('leaves a plan without changes of the course as it is', () => {
    expect(change(planner, (p) => ({ ...p, notes: { ...p.notes } }))).toEqual(
      planner,
    );
  });

  it('is kept by the stored plan', () => {
    const plan = reviewLesson(opened, FIRST, TODAY, 'partly');
    expect(plannerError(plan)).toBeNull();
    const read = readPlanner(JSON.parse(planText(plan)));
    expect(read?.lessons).toEqual(plan.lessons);
    expect(read?.interviews).toEqual(plan.interviews);
  });

  it('is refused with a wrong day or grade', () => {
    const wrong = [
      { id: FIRST, theory: 'yesterday' },
      { id: FIRST, reviews: [{ day: TODAY, grade: 'great' }] },
    ];
    for (const lesson of wrong)
      expect(
        plannerError({ ...planner, lessons: [lesson] } as Planner),
      ).not.toBeNull();
  });
});

describe('repeats', () => {
  const lesson = { id: FIRST, theory: '2026-12-01', practice: '2026-12-03' };
  const review = (day: string) => ({ day, grade: 'yes' as const });

  it('come 1, 3, 7, 14 and 30 days after the lesson', () => {
    const days: string[] = [];
    for (let day = nextReview(lesson); day;) {
      days.push(day);
      day = nextReview({ ...lesson, reviews: days.map(review) });
    }
    expect(days).toEqual(
      [1, 3, 7, 14, 30].map((n) => addDays('2026-12-03', n)),
    );
  });

  it('that were missed are covered by one', () => {
    const reviews = [review('2026-12-11')]; // 8 days after
    expect(nextReview({ ...lesson, reviews })).toBe('2026-12-17');
  });

  it('do not come before both parts are done', () => {
    expect(nextReview({ id: FIRST, theory: TODAY })).toBeNull();
  });

  it('count the advanced lesson of the topic', () => {
    const advanced = { id: FIRST_ADVANCED, theory: '2026-12-04' };
    expect(nextReview(lesson, advanced)).toBe('2026-12-06');
  });

  it('say that the advanced lesson planned for today counts', () => {
    const at = addDays(TODAY, 1);
    const [first] = dueReviews(opened, at);
    expect(first?.isCovered).toBe(false);
    const planned = planCourse(
      opened,
      [
        {
          day: at,
          items: [
            {
              skill: 'python-ai-a1',
              step: FIRST_ADVANCED,
              title: '',
              minutes: 90,
            },
          ],
        },
      ],
      TODAY,
      () => 'task',
    );
    expect(dueReviews(planned, at)[0]?.isCovered).toBe(true);
    const learned = setLessonPart(planned, FIRST_ADVANCED, 'theory', at);
    expect(
      dueReviews(learned, at).map(({ lesson: { id } }) => id),
    ).not.toContain(FIRST);
  });

  it('are marked once a day', () => {
    const done = both(planner, FIRST);
    const twice = reviewLesson(
      reviewLesson(done, FIRST, TODAY, 'no'),
      FIRST,
      TODAY,
      'yes',
    );
    expect(twice.lessons[0]?.reviews).toEqual([{ day: TODAY, grade: 'yes' }]);
  });
});

describe('the interview', () => {
  it('has ten questions for every module, on its own topics', () => {
    expect(QUESTION_TOPICS).toHaveLength(60);
    QUESTION_TOPICS.forEach((topic, i) =>
      expect(Math.floor((topic - 1) / 5)).toBe(Math.floor(i / 10)),
    );
  });

  it('counts a question without an answer as not known', () => {
    const plan = interviewed(planner, (n) => (n <= 30 ? 'yes' : null));
    const last = lastInterview(plan);
    expect(last && scoreOf(last).total).toBe(0.5);
    expect(openInterview(plan)).toBeUndefined();
  });

  it('marks its thresholds by itself, a weak module does not pass', () => {
    // 54 of 60, but only 4 of 10 in the first module
    const plan = interviewed(planner, (n) => (n <= 6 ? 'no' : 'yes'));
    expect(stepOf(plan, INTERVIEW.total)?.done).toBe(true);
    expect(stepOf(plan, INTERVIEW.modules)?.done).toBe(false);
    const byHand = change(plan, (p) =>
      setStep(p, INTERVIEW.skill, INTERVIEW.modules, true),
    );
    expect(stepOf(byHand, INTERVIEW.modules)?.done).toBe(false);
  });

  it('is repeated on the weak topics alone', () => {
    const plan = interviewed(planner, (n) => (n <= 4 ? 'no' : 'yes'));
    const last = lastInterview(plan);
    if (!last) throw new Error('no result');
    expect(weakTopics(scoreOf(last))).toEqual([1]);
    const again = openInterview(startInterview(plan, 'again', TODAY, last));
    expect(Object.keys(again?.answers ?? {})).toHaveLength(56);
    expect(again?.answers['1']).toBeUndefined();
  });

  it('that was passed stays passed after a worse one', () => {
    const worse = interviewed(opened, () => 'no', 'worse');
    expect(stepOf(worse, INTERVIEW.total)?.done).toBe(true);
    expect(courseMeasures(worse).interview).toBe(0);
  });

  it('leaves a finished task done when the result is not enough', () => {
    const plan = planCourse(
      planner,
      [
        {
          day: TODAY,
          items: [
            {
              skill: INTERVIEW.skill,
              step: INTERVIEW.total,
              title: '',
              minutes: 120,
            },
          ],
        },
      ],
      TODAY,
      () => 'task',
    );
    const done = change(plan, (p) => toggleTask(p, 'task'));
    expect(done.tasks.find(({ id }) => id === 'task')?.done).toBe(true);
    expect(stepOf(done, INTERVIEW.total)?.done).toBe(false);
  });
});

describe('the advanced level', () => {
  const skillsOf = (plan: Planner) =>
    plan.trees.find(({ id }) => isCourse(id))?.skills ?? [];
  const status = (plan: Planner, id: string) => {
    const skill = findSkill(plan, id);
    return skill && statusOf(skill, skillsOf(plan));
  };

  it('is closed until every condition is met', () => {
    expect(advancedConditions(planner).every(({ isMet }) => !isMet)).toBe(true);
    expect(status(planner, 'python-ai-a1')).toBe('locked');
    expect(advancedConditions(opened).every(({ isMet }) => isMet)).toBe(true);
    expect(status(opened, 'python-ai-a1')).toBe('open');
    expect(nextLesson(opened)?.id).toBe(FIRST_ADVANCED);
  });

  it('cannot be entered by a tick, by a lesson or by a task', () => {
    const ticked = change(planner, (p) =>
      setStep(p, 'python-ai-a1', FIRST_ADVANCED, true),
    );
    expect(stepOf(ticked, FIRST_ADVANCED)?.done).toBe(false);
    expect(ticked.lessons).toEqual([]);
    expect(setLessonPart(planner, FIRST_ADVANCED, 'theory', TODAY)).toBe(
      planner,
    );
  });

  it('is closed even where a step was ticked before', () => {
    const old: Planner = {
      ...planner,
      trees: planner.trees.map((tree) => ({
        ...tree,
        skills: tree.skills.map((skill) => ({
          ...skill,
          steps: skill.steps.map((step) =>
            step.id === FIRST_ADVANCED ? { ...step, done: true } : step,
          ),
        })),
      })),
    };
    expect(status(old, 'python-ai-a1')).toBe('locked');
    const goal = old.goals.find(({ id }) => isCourse(id));
    expect(goal && nextPart(old, goal)?.text).toBe('01. Python Core');
  });

  it('comes in the order of the program, whatever was started early', () => {
    const base = COURSE_LESSONS.filter(
      ({ skill }) => skill === 'python-ai-i1',
    ).reduce((next, { id }) => both(next, id), planner);
    const early = both(base, 'python-ai-i3-1');
    const goal = early.goals.find(({ id }) => isCourse(id));
    if (!goal) throw new Error('no goal');
    expect(skillParts(early, goal).length).toBeGreaterThan(0);
    expect(nextPart(early, goal)?.text).toBe('06. SQLAlchemy');
    expect(nextLesson(early)?.title).toBe('06. SQLAlchemy');
  });
});

describe('planning', () => {
  const plan: CoursePlan = {
    from: '2026-12-30', // Wednesday
    days: [1, 3, 5],
    minutes: 120,
    isWhole: false,
    isAgain: false,
  };

  it('fills the chosen days and gives a long lesson its own', () => {
    const days = courseDays(planner, plan);
    expect(days.slice(0, 3).map(({ day }) => day)).toEqual([
      '2026-12-30',
      '2027-01-01',
      '2027-01-04',
    ]);
    expect(days.slice(0, 15).every(({ items }) => items.length === 2)).toBe(
      true,
    );
    expect(days[15]?.items.map(({ step }) => step)).toEqual([INTERVIEW.total]);
    const short = courseDays(planner, { ...plan, minutes: 60, isWhole: true });
    expect(short).toHaveLength(61);
    expect(short.at(-1)?.items[0]?.minutes).toBe(90);
  });

  it('makes tasks once, with their length and area', () => {
    let n = 0;
    const newId = () => `task-${++n}`;
    const planned = planCourse(
      planner,
      courseDays(planner, plan),
      TODAY,
      newId,
    );
    const tasks = planned.tasks.filter(({ step }) =>
      step?.skill.startsWith('python-ai'),
    );
    expect(tasks).toHaveLength(31);
    expect(tasks[0]).toMatchObject({
      date: '2026-12-30',
      dir: 'python',
      minutes: 60,
    });
    expect(courseDays(planned, plan)).toEqual([]);
    const moved = planCourse(
      planned,
      courseDays(planned, { ...plan, from: '2027-02-01', isAgain: true }),
      TODAY,
      newId,
    );
    expect(moved.tasks).toHaveLength(planned.tasks.length);
    expect(moved.tasks.find(({ id }) => id === 'task-1')?.date).toBe(
      '2027-02-01',
    );
  });

  it('leaves room for the lessons a day already has', () => {
    const [first] = courseDays(planner, plan);
    const one = planCourse(
      planner,
      first ? [{ ...first, items: first.items.slice(0, 1) }] : [],
      TODAY,
      () => 'task',
    );
    expect(courseDays(one, plan)[0]?.items).toHaveLength(1);
  });

  it('has nothing to say without days, or once all is done', () => {
    expect(courseDays(planner, { ...plan, days: [] })).toEqual([]);
    expect(courseDays(opened, plan)).toEqual([]);
  });
});

it('measures theory, practice, repeats and the interview apart', () => {
  expect(courseMeasures(planner)).toEqual({
    knowledge: 0,
    implementation: 0,
    retention: null,
    interview: null,
  });
  const half = setLessonPart(
    both(planner, FIRST),
    'python-ai-i1-2',
    'theory',
    TODAY,
  );
  const graded = reviewLesson(half, FIRST, TODAY, 'partly');
  expect(courseMeasures(graded)).toEqual({
    knowledge: 2 / 60,
    implementation: 1 / 60,
    retention: 0.5,
    interview: null,
  });
});

it('every lesson says how long it takes', () => {
  expect(COURSE_LESSONS).toHaveLength(60);
  expect(lessonsOf(planner)).toHaveLength(60);
  expect(courseMinutes(FIRST)).toBe(60);
  expect(courseMinutes(FIRST_ADVANCED)).toBe(90);
});

it('an older plan gets the area of Python', () => {
  const task = {
    id: 't',
    title: 'Lesson',
    date: TODAY,
    time: null,
    done: false,
    dir: 'front' as const,
  };
  const old: Planner = {
    ...planner,
    trees: planner.trees.map((tree) => ({ ...tree, dir: 'front' as const })),
    tasks: [
      { ...task, step: { skill: 'python-ai-i1', step: FIRST } },
      { ...task, id: 'own' },
    ],
  };
  const read = readPlanner({ format: 6, plan: old });
  expect(read?.trees.map(({ id, dir }) => [isCourse(id), dir])).toEqual(
    old.trees.map(({ id }) => [
      isCourse(id),
      isCourse(id) ? 'python' : 'front',
    ]),
  );
  expect(read?.tasks.map(({ dir }) => dir)).toEqual(['python', 'front']);
  // The user may move the roadmap to another area later.
  const kept = readPlanner({ format: 7, plan: old });
  expect(kept?.trees.every(({ dir }) => dir === 'front')).toBe(true);
});

it('a hidden course leaves the lists, but a goal of the user still counts on it', () => {
  const view = withoutCourse(planner);
  expect(shownTrees(view).some(({ id }) => isCourse(id))).toBe(false);
  expect(shownTrees(planner)).toBe(planner.trees);
  expect(findSkill(view, 'python-ai-i1')).toBeDefined();
});

describe('the course stays whole', () => {
  const locked = (plan: Planner) => {
    const tree = plan.trees.find(({ id }) => isCourse(id));
    const skill = findSkill(plan, 'python-ai-a1');
    return tree && skill && statusOf(skill, tree.skills);
  };

  it('when a skill loses what it opens after', () => {
    const skill = findSkill(planner, 'python-ai-a1');
    if (!skill) throw new Error('no skill');
    const free = saveSkill(planner, 'python-ai', { ...skill, requires: [] });
    expect(locked(free)).toBe('open');
    expect(locked(change(planner, () => free))).toBe('locked');
    // A plan that was changed so before
    expect(locked(healCourse(free, TODAY))).toBe('locked');
  });

  it('when a skill or a step of it is deleted', () => {
    const removed = change(planner, (p) =>
      removeSkill(p, 'python-ai', INTERVIEW.skill),
    );
    expect(findSkill(removed, INTERVIEW.skill)?.steps).toHaveLength(4);
    expect(locked(removed)).toBe('locked');
    const skill = findSkill(planner, 'python-ai-i1');
    if (!skill) throw new Error('no skill');
    const own = { id: 'own', text: 'Mine', done: false };
    const cut = change(planner, (p) =>
      saveSkill(p, 'python-ai', {
        ...skill,
        name: 'My name',
        steps: [...skill.steps.slice(1), own],
      }),
    );
    const kept = findSkill(cut, 'python-ai-i1');
    expect(kept?.name).toBe('My name');
    expect(kept?.steps.map(({ id }) => id)).toEqual([
      ...skill.steps.map(({ id }) => id),
      'own',
    ]);
  });
});

describe('a plan of format 6', () => {
  const steps = ['python-ai-i1-1', 'python-ai-i1-2', INTERVIEW.total];
  const old = {
    ...planner,
    lessons: undefined,
    interviews: undefined,
    trees: planner.trees.map((tree) => ({
      ...tree,
      skills: tree.skills.map((skill) => ({
        ...skill,
        steps: skill.steps.map((step) => ({
          ...step,
          done: steps.includes(step.id),
        })),
      })),
    })),
    tasks: [
      {
        id: 't',
        title: 'Lesson',
        date: '2020-01-10',
        time: null,
        done: true,
        dir: 'front',
        step: { skill: 'python-ai-i1', step: 'python-ai-i1-1' },
      },
    ],
  };
  const read = readPlanner({ format: 6, plan: old });
  if (!read) throw new Error('not read');

  it('gets the lessons of the steps that were done', () => {
    expect(courseMeasures(read)).toMatchObject({
      knowledge: 2 / 60,
      implementation: 2 / 60,
    });
    expect(read.lessons[0]).toEqual({
      id: FIRST,
      theory: '2020-01-10',
      practice: '2020-01-10',
    });
    expect(
      dueReviews(read, '2020-01-11').map(({ lesson }) => lesson.id),
    ).toEqual([FIRST]);
  });

  it('does not open a step when another part of the course changes', () => {
    const next = change(read, (p) =>
      setLessonPart(p, 'python-ai-i1-3', 'theory', TODAY),
    );
    for (const id of steps) expect(stepOf(next, id)?.done).toBe(true);
  });

  it('keeps a threshold that was marked by hand', () => {
    const condition = advancedConditions(read)[2];
    expect(condition).toMatchObject({ value: 'marked before', isMet: true });
    const failed = interviewed(read, () => 'no');
    expect(stepOf(failed, INTERVIEW.total)?.done).toBe(true);
  });
});

it('a deleted result takes its thresholds away', () => {
  const none = change(opened, (p) => removeInterview(p, 'try'));
  expect(stepOf(none, INTERVIEW.total)?.done).toBe(false);
});

it('the interview is planned again while a module is weak', () => {
  const base = finished(planner, 'intermediate');
  // 56 of 60, four of ten missed in the first module
  const weak = interviewed(base, (n) => (n <= 4 ? 'no' : 'yes'));
  expect(stepOf(weak, INTERVIEW.total)?.done).toBe(true);
  const plan: CoursePlan = {
    from: TODAY,
    days: [1, 2, 3, 4, 5],
    minutes: 60,
    isWhole: true,
    isAgain: false,
  };
  const days = courseDays(weak, plan);
  expect(days[0]?.items).toMatchObject([
    { step: INTERVIEW.modules, minutes: 120 },
  ]);
  expect(days[1]?.items[0]?.step).toBe(FIRST_ADVANCED);
  let n = 0;
  const planned = planCourse(weak, days, TODAY, () => `t${++n}`);
  expect(courseDays(planned, plan)).toEqual([]);
  expect(courseDays(opened, plan)[0]?.items[0]?.step).toBe(FIRST_ADVANCED);
});

describe('the order of the stages', () => {
  const plan: CoursePlan = {
    from: TODAY,
    days: [1, 2, 3, 4, 5],
    minutes: 60,
    isWhole: true,
    isAgain: false,
  };
  const base = finished(planner, 'intermediate');
  const weak = interviewed(base, (n) => (n <= 4 ? 'no' : 'yes'));
  let n = 0;
  const made = (before: Planner, options: CoursePlan) =>
    planCourse(before, courseDays(before, options), TODAY, () => `own-${++n}`);
  const dateOf = (planned: Planner, id: string) =>
    planned.tasks.find(({ step, done }) => step?.step === id && !done)?.date ??
    '';
  const advanced = COURSE_LESSONS.filter(({ level }) => level === 'advanced');
  // The advanced level takes every day from today on, the retake is not in the plan.
  const all = made(weak, { ...plan, from: '2026-12-29' });
  const ahead: Planner = {
    ...all,
    tasks: all.tasks.filter(({ step }) => step?.step !== INTERVIEW.modules),
  };

  it('puts a retake before the advanced lessons that are planned', () => {
    for (const isWhole of [true, false])
      for (const isAgain of [true, false]) {
        const options = { ...plan, isWhole, isAgain };
        const next = made(ahead, options);
        const dates = [INTERVIEW.modules, ...advanced.map(({ id }) => id)].map(
          (id) => dateOf(next, id),
        );
        expect(dates).toEqual([...dates].sort());
        expect(new Set(dates).size).toBe(31);
        expect(next.tasks).toHaveLength(ahead.tasks.length + 1);
      }
    const items = courseDays(ahead, plan).flatMap((one) => one.items);
    expect(items.filter(({ isMoved }) => isMoved)).toHaveLength(30);
  });

  it('leaves the advanced lessons alone if the retake fits before them', () => {
    const later = made({ ...weak, tasks: [] }, { ...plan, from: '2027-02-01' });
    const without: Planner = {
      ...later,
      tasks: later.tasks.filter(({ step }) => step?.step !== INTERVIEW.modules),
    };
    const items = courseDays(without, plan).flatMap((one) => one.items);
    expect(items.map(({ step }) => step)).toEqual([INTERVIEW.modules]);
  });

  it('mends a plan where the retake already stands after them', () => {
    const wrong: Planner = {
      ...all,
      tasks: all.tasks.map((task) =>
        task.step?.step === INTERVIEW.modules
          ? { ...task, date: '2027-03-01' }
          : task,
      ),
    };
    const next = made(wrong, plan);
    expect(dateOf(next, INTERVIEW.modules)).toBe('2027-03-01');
    expect(dateOf(next, FIRST_ADVANCED) >= '2027-03-01').toBe(true);
    expect(courseDays(next, plan)).toEqual([]);
  });

  it('moves the interview behind a lesson of the first level', () => {
    const early: Planner = {
      ...planner,
      tasks: made({ ...planner, tasks: [] }, plan).tasks.filter(
        ({ step }) => step?.step !== 'python-ai-i6-5',
      ),
    };
    const next = made(early, plan);
    expect(dateOf(next, INTERVIEW.total) > dateOf(next, 'python-ai-i6-5')).toBe(
      true,
    );
    expect(dateOf(next, FIRST_ADVANCED) > dateOf(next, INTERVIEW.total)).toBe(
      true,
    );
  });

  it('has nothing to add to its own plan, whatever the time of a day', () => {
    for (const minutes of [60, 90, 120, 180]) {
      const options = { ...plan, minutes };
      expect(courseDays(made(planner, options), options)).toEqual([]);
    }
  });
});
