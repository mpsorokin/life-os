// How far the Python course is. A lesson has two parts, the theory and the practice, each
// with the day it was done. Its step in the roadmap is done once both are, and the other
// way round: see syncCourse. Days to repeat, the results of an interview and the way to
// the advanced level are worked out from what is stored and are not stored themselves.
import { addDays, upsert, weekdayOf } from '@/shared/lib/index.ts';
import {
  COURSE_LESSONS,
  courseMinutes,
  INTERVIEW,
  isMarkedByInterview,
  withWholeCourse,
  type CourseLesson,
} from './course.ts';
import { findSkill, isShut, lockedBy, setStep } from './skills.ts';
import { planItem, stepItem } from '../tasks/steps.ts';
import type {
  Grade,
  Interview,
  Lesson,
  Planner,
  Skill,
  Step,
} from '../types.ts';

/* Lessons */

export type LessonPart = 'theory' | 'practice';

export interface LessonState extends CourseLesson {
  step: Step;
  record: Lesson;
  waits: Skill[]; // the lesson cannot be done before these
}

export function lessonsOf(planner: Planner): LessonState[] {
  const records = new Map(planner.lessons.map((one) => [one.id, one]));
  const skills = new Map(
    planner.trees.flatMap((tree) =>
      tree.skills.map((skill) => [skill.id, { skill, tree }] as const),
    ),
  );
  return COURSE_LESSONS.flatMap((lesson) => {
    const found = skills.get(lesson.skill);
    const step = found?.skill.steps.find(({ id }) => id === lesson.id);
    if (!found || !step) return [];
    return [
      {
        ...lesson,
        step,
        record: records.get(lesson.id) ?? { id: lesson.id },
        waits:
          lesson.level === 'advanced'
            ? lockedBy(found.skill, found.tree.skills)
            : [],
      },
    ];
  });
}

const isWhole = ({ theory, practice }: Lesson) => !!theory && !!practice;

const saveLesson = (planner: Planner, lesson: Lesson): Planner => ({
  ...planner,
  lessons: upsert(planner.lessons, lesson),
});

export function setLessonPart(
  planner: Planner,
  id: string,
  part: LessonPart,
  day: string | null, // null: it is not done
): Planner {
  const lesson = lessonsOf(planner).find((one) => one.id === id);
  if (!lesson || (day !== null && lesson.waits.length > 0)) return planner;
  const record = { ...lesson.record, [part]: day ?? undefined };
  const next = saveLesson(planner, record);
  return lesson.step.done === isWhole(record)
    ? next
    : setStep(next, lesson.skill, id, isWhole(record));
}

// What to do next in the order of the course. Null: all is done, or the interview is next.
export const nextLesson = (planner: Planner): LessonState | null =>
  lessonsOf(planner).find(
    ({ step, waits }) => !step.done && waits.length === 0,
  ) ?? null;

/* Repeating */

export const REVIEW_DAYS = [1, 3, 7, 14, 30];

const GRADES: Record<Grade, number> = { yes: 1, partly: 0.5, no: 0 };

const mean = (values: number[]): number | null =>
  values.length === 0
    ? null
    : values.reduce((a, b) => a + b, 0) / values.length;

export function reviewLesson(
  planner: Planner,
  id: string,
  day: string,
  grade: Grade,
): Planner {
  const lesson = planner.lessons.find((one) => one.id === id);
  if (!lesson) return planner;
  const others = (lesson.reviews ?? []).filter((one) => one.day !== day);
  return saveLesson(planner, {
    ...lesson,
    reviews: [...others, { day, grade }],
  });
}

// The day to repeat the lesson next, null: it is not finished yet, or all is repeated.
// One that is late stands for all the days before it. The advanced lesson of the topic
// begins with what the first one was about, so its day counts too.
export function nextReview(record: Lesson, advanced?: Lesson): string | null {
  const { theory, practice, reviews = [] } = record;
  if (!theory || !practice) return null;
  const from = theory > practice ? theory : practice;
  const last = [...reviews.map(({ day }) => day), advanced?.theory ?? '']
    .filter((day) => day >= from)
    .reduce((a, b) => (a > b ? a : b), from);
  return (
    REVIEW_DAYS.map((days) => addDays(from, days)).find((day) => day > last) ??
    null
  );
}

export interface DueReview {
  lesson: LessonState;
  day: string;
  // The advanced lesson is planned for today and will count as this one
  isCovered: boolean;
}

const twinOf = (lessons: LessonState[], { topic, level }: LessonState) =>
  level === 'intermediate'
    ? lessons.find((one) => one.topic === topic && one.level === 'advanced')
    : undefined;

// The lessons with a day to repeat them, the earliest first
export function reviewsOf(planner: Planner, today: string): DueReview[] {
  const lessons = lessonsOf(planner);
  return lessons
    .flatMap((lesson) => {
      const twin = twinOf(lessons, lesson);
      const day = nextReview(lesson.record, twin?.record);
      const isCovered =
        twin !== undefined &&
        planner.tasks.some(
          ({ step, date, done }) =>
            step?.step === twin.id && date === today && !done,
        );
      return day ? [{ lesson, day, isCovered }] : [];
    })
    .sort((a, b) => a.day.localeCompare(b.day));
}

export const dueReviews = (planner: Planner, today: string) =>
  reviewsOf(planner, today).filter(({ day }) => day <= today);

/* The interview */

export const QUESTIONS_IN_MODULE = 10;
// The topic of each of the 60 questions, ten for a module, see
// python-ai-intermediate-interview.md. The number of a question is its key.
export const QUESTION_TOPICS = [
  ...[1, 1, 1, 1, 2, 2, 3, 3, 4, 5],
  ...[6, 6, 6, 7, 8, 8, 9, 9, 10, 10],
  ...[11, 11, 11, 11, 11, 12, 13, 14, 14, 15],
  ...[19, 16, 16, 16, 17, 17, 18, 18, 19, 20],
  ...[21, 21, 21, 22, 23, 23, 23, 24, 24, 25],
  ...[26, 26, 27, 27, 27, 28, 28, 29, 29, 28],
];
export const PASS = 0.8;
export const PASS_MODULE = 0.7; // a topic below it is a weak one

export interface InterviewScore {
  total: number; // 0…1, like the next two
  modules: number[];
  topics: Map<number, number>;
}

// A question without an answer counts as one that was not known.
export function scoreOf({ answers }: Interview): InterviewScore {
  const points = QUESTION_TOPICS.map(
    (_, i) => GRADES[answers[String(i + 1)] ?? 'no'],
  );
  const share = (list: number[]) => mean(list) ?? 0;
  const topics = new Map(
    [...new Set(QUESTION_TOPICS)]
      .sort((a, b) => a - b)
      .map((topic) => [
        topic,
        share(points.filter((_, i) => QUESTION_TOPICS[i] === topic)),
      ]),
  );
  return {
    total: share(points),
    modules: Array.from(
      { length: points.length / QUESTIONS_IN_MODULE },
      (_, i) =>
        share(
          points.slice(i * QUESTIONS_IN_MODULE, (i + 1) * QUESTIONS_IN_MODULE),
        ),
    ),
    topics,
  };
}

export const weakTopics = (score: InterviewScore) =>
  [...score.topics].flatMap(([topic, share]) =>
    share < PASS_MODULE ? topic : [],
  );

const isEach = ({ modules }: InterviewScore) =>
  modules.every((share) => share >= PASS_MODULE);
const isPassed = (score: InterviewScore) =>
  score.total >= PASS && isEach(score);

export const openInterview = ({ interviews }: Planner) =>
  interviews.find(({ finished }) => !finished);
// The one that was finished last
export const lastInterview = ({ interviews }: Planner) =>
  interviews.reduce<Interview | undefined>(
    (last, one) =>
      one.finished && one.finished >= (last?.finished ?? '') ? one : last,
    undefined,
  );

// Again only what was weak: the answers on the other topics are taken over.
export function startInterview(
  planner: Planner,
  id: string,
  day: string,
  before?: Interview,
): Planner {
  if (openInterview(planner)) return planner;
  const weak = new Set(before ? weakTopics(scoreOf(before)) : []);
  const answers = Object.fromEntries(
    Object.entries(before?.answers ?? {}).filter(
      ([question]) => !weak.has(QUESTION_TOPICS[Number(question) - 1] ?? 0),
    ),
  );
  return {
    ...planner,
    interviews: [...planner.interviews, { id, date: day, answers }],
  };
}

const changeInterview = (
  planner: Planner,
  id: string,
  change: (interview: Interview) => Interview,
): Planner => ({
  ...planner,
  interviews: planner.interviews.map((one) =>
    one.id === id ? change(one) : one,
  ),
});

export const answerQuestion = (
  planner: Planner,
  id: string,
  question: number,
  grade: Grade,
) =>
  changeInterview(planner, id, (one) => ({
    ...one,
    answers: { ...one.answers, [question]: grade },
  }));

export const finishInterview = (planner: Planner, id: string, day: string) =>
  changeInterview(planner, id, (one) => ({ ...one, finished: day }));

export const removeInterview = (planner: Planner, id: string): Planner => ({
  ...planner,
  interviews: planner.interviews.filter((one) => one.id !== id),
});

/* The way to the advanced level */

export interface Condition {
  name: string;
  value: string;
  isMet: boolean;
}

// Once passed, a worse try later takes nothing away.
const decidingScore = ({ interviews }: Planner, last?: Interview) => {
  const passed = interviews
    .filter(({ finished }) => finished)
    .map(scoreOf)
    .find(isPassed);
  return passed ?? (last && scoreOf(last));
};

const percent = (share: number) => `${Math.floor(share * 100 + 1e-9)}%`;

export function advancedConditions(planner: Planner): Condition[] {
  const lessons = lessonsOf(planner).filter(
    ({ level }) => level === 'intermediate',
  );
  const score = decidingScore(planner, lastInterview(planner));
  const steps = findSkill(planner, INTERVIEW.skill)?.steps ?? [];
  const part = (name: string, key: LessonPart): Condition => {
    const done = lessons.filter(({ record }) => record[key]).length;
    return {
      name,
      value: `${done} of ${lessons.length}`,
      isMet: done === lessons.length,
    };
  };
  const passed = passedBy(planner);
  const threshold = (
    name: string,
    id: string,
    valueOf: (score: InterviewScore) => string,
  ): Condition => {
    const isMet = steps.some((step) => step.id === id && step.done);
    return {
      name,
      value:
        isMet && !passed.get(id)
          ? 'marked before'
          : score
            ? valueOf(score)
            : 'not yet',
      isMet,
    };
  };
  const own = (name: string, id: string): Condition[] =>
    steps
      .filter((step) => step.id === id)
      .map(({ done }) => ({
        name,
        value: done ? 'yes' : 'not yet',
        isMet: done,
      }));
  return [
    part('Theory of the lessons', 'theory'),
    part('Practice of the lessons', 'practice'),
    threshold(`Interview, ${percent(PASS)} or more`, INTERVIEW.total, (one) =>
      percent(one.total),
    ),
    threshold(
      `Every module, ${percent(PASS_MODULE)} or more`,
      INTERVIEW.modules,
      (one) => `lowest ${percent(Math.min(...one.modules))}`,
    ),
    ...own('Working prototype', INTERVIEW.prototype),
    ...own('Architecture explained on my own', INTERVIEW.architecture),
  ];
}

/* The four measures */

export interface CourseMeasures {
  knowledge: number; // the share of the lessons whose theory is done
  implementation: number; // the same for the practice
  retention: number | null; // the marks of the repeats, by lesson. null: none yet
  interview: number | null; // the last finished interview
}

export const retentionOf = (records: Lesson[]): number | null =>
  mean(
    records.flatMap(
      ({ reviews = [] }) =>
        mean(reviews.map(({ grade }) => GRADES[grade])) ?? [],
    ),
  );

export function courseMeasures(planner: Planner): CourseMeasures {
  const records = lessonsOf(planner).map(({ record }) => record);
  const last = lastInterview(planner);
  const share = (part: LessonPart) =>
    mean(records.map((record) => (record[part] ? 1 : 0))) ?? 0;
  return {
    knowledge: share('theory'),
    implementation: share('practice'),
    retention: retentionOf(records),
    interview: last ? scoreOf(last).total : null,
  };
}

/* The roadmap and the lessons say the same */

// How far the interview gets with the results there are
function passedBy(planner: Planner): Map<string, boolean> {
  const score = decidingScore(planner, lastInterview(planner));
  return new Map([
    [INTERVIEW.total, score !== undefined && score.total >= PASS],
    [INTERVIEW.modules, score !== undefined && isEach(score)],
  ]);
}

function agree(
  before: Planner,
  after: Planner,
  dayOf: (step: string) => string, // a lesson was done on, if only its step is known
): Planner {
  let next = withWholeCourse(after);
  const was = new Set(
    lessonsOf(before).flatMap(({ id, step }) => (step.done ? id : [])),
  );
  for (const { id, skill, step, record } of lessonsOf(next)) {
    if (step.done === isWhole(record)) continue;
    if (step.done)
      next = saveLesson(next, {
        ...record,
        theory: record.theory ?? dayOf(id),
        practice: record.practice ?? dayOf(id),
      });
    else if (was.has(id))
      // It was opened again just now.
      next = saveLesson(next, {
        ...record,
        theory: undefined,
        practice: undefined,
      });
    // Two tabs have each done a half of it.
    else if (!isShut(next, skill)) next = setStep(next, skill, id, true);
  }

  // A mark made before the app counted the results stays until they say more.
  const [had, has] = [passedBy(before), passedBy(next)];
  const stepsBefore = findSkill(before, INTERVIEW.skill)?.steps ?? [];
  for (const { id, done } of findSkill(next, INTERVIEW.skill)?.steps ?? []) {
    if (!isMarkedByInterview(id)) continue;
    const isKept =
      !had.get(id) && stepsBefore.some((step) => step.id === id && step.done);
    const isMet = has.get(id) === true || isKept;
    if (done !== isMet)
      next = {
        ...setStep(next, INTERVIEW.skill, id, isMet),
        // A task that was done stays done, even if the result was not enough.
        ...(!isMet && { tasks: next.tasks }),
      };
  }
  return next;
}

// Run after every change of the plan: a step may be done from the roadmap, from a goal or
// with its task, and the thresholds of the interview are never marked by hand.
export const syncCourse = (
  before: Planner,
  after: Planner,
  today: string,
): Planner =>
  before.trees === after.trees &&
  before.lessons === after.lessons &&
  before.interviews === after.interviews
    ? after
    : agree(before, after, () => today);

// The same for a plan that was read or put together from two tabs. It takes nothing away:
// a step that is done gives its lesson the day of its task, or today.
export const healCourse = (planner: Planner, today: string): Planner =>
  agree(planner, planner, (id) => {
    const day = planner.tasks.find(
      ({ step, done }) => done && step?.step === id,
    )?.date;
    return day && day < today ? day : today;
  });

/* Lessons by days */

export interface CoursePlan {
  from: string;
  days: number[]; // weekdays, 1 = Monday
  minutes: number; // in one day
  isWhole: boolean; // the advanced level too
  isAgain: boolean; // moves what is planned already
}

interface PlannedStep {
  skill: string;
  step: string;
  title: string;
  minutes: number;
  isMoved?: boolean; // had a day, but too early: it cannot be done by then
}
export interface CourseDay {
  day: string;
  items: PlannedStep[];
}

// The open lessons in the order of the course: the first level, the interview, the advanced
// level. A day takes as many as fit whole, and what is planned there already takes its
// time. What is planned stays where it is, unless something of an earlier stage comes
// later: then its whole stage moves behind that.
export function courseDays(planner: Planner, plan: CoursePlan): CourseDay[] {
  if (plan.days.length === 0) return [];
  const lessons = lessonsOf(planner);
  const ofLevel = (level: LessonState['level']) =>
    lessons.filter((one) => one.level === level);
  // One interview for both thresholds: 80% may be there while a module is still weak.
  const interview = findSkill(planner, INTERVIEW.skill)?.steps.find(
    ({ id, done }) => isMarkedByInterview(id) && !done,
  );
  const stages: { skill: string; step: Step }[][] = [
    ofLevel('intermediate'),
    interview ? [{ skill: INTERVIEW.skill, step: interview }] : [],
    ofLevel('advanced'),
  ];
  const tasks = new Map(
    planner.tasks.flatMap((task) =>
      task.step && !task.done ? [[task.step.step, task] as const] : [],
    ),
  );
  const dateOf = ({ step }: { step: Step }) => tasks.get(step.id)?.date ?? '';

  const result: CourseDay[] = [];
  const taken = new Map<string, number>();
  let day = '';
  let used = 0;
  const goTo = (next: string) => {
    day = next;
    while (!plan.days.includes(weekdayOf(day))) day = addDays(day, 1);
    used = taken.get(day) ?? 0;
  };
  const take = (date: string, minutes: number) =>
    taken.set(date, (taken.get(date) ?? 0) + minutes);

  let planned = ''; // the last day the stages before have had
  let placed = ''; // the last day given to them here
  stages.forEach((stage, i) => {
    const open = stage.filter(({ step }) => !step.done);
    const isAsked = i < 2 || plan.isWhole;
    const isFree = ({ step }: { step: Step }) =>
      isAsked && (plan.isAgain || !tasks.has(step.id));
    const isEarly = open.some((one) => {
      const date = dateOf(one);
      return date && !isFree(one) && (date < planned || date <= placed);
    });
    const items = open.filter(
      (one) => isFree(one) || (isEarly && dateOf(one) !== ''),
    );
    const before = planned;
    for (const one of open) {
      const date = dateOf(one);
      if (!date || items.includes(one)) continue;
      take(date, tasks.get(one.step.id)?.minutes ?? 60);
      if (date > planned) planned = date;
    }
    goTo([plan.from, before, day].reduce((x, y) => (x > y ? x : y)));
    for (const one of items) {
      const { skill, step } = one;
      const minutes = courseMinutes(step.id) ?? 60;
      // A lesson longer than the time of a day gets a day of its own.
      while (used > 0 && used + minutes > plan.minutes) goTo(addDays(day, 1));
      const item: PlannedStep = {
        skill,
        step: step.id,
        title: step.text,
        minutes,
        ...(!isFree(one) && { isMoved: true }),
      };
      const last = result.at(-1);
      if (last?.day === day) last.items.push(item);
      else result.push({ day, items: [item] });
      take(day, minutes);
      used += minutes;
      placed = day;
    }
  });
  return result;
}

// Puts the days in the plan. A step that has a task already gets it moved.
export function planCourse(
  planner: Planner,
  days: CourseDay[],
  created: string,
  newId: () => string,
): Planner {
  return days
    .flatMap(({ day, items }) => items.map((item) => ({ day, item })))
    .reduce((next, { day, item }) => {
      const plannable = stepItem(next, {
        kind: 'skill',
        owner: item.skill,
        step: item.step,
      });
      return plannable
        ? planItem(
            next,
            plannable,
            { date: day, time: null },
            { id: newId(), created },
          )
        : next;
    }, planner);
}
