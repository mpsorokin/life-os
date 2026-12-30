import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { lostLinks, plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner, ownInExample } from '../data/example.ts';
import { planText, readPlanner } from '../data/migrate.ts';
import {
  courseStore,
  courseText,
  courseTextOrder,
  isCourse,
  withoutCourse,
  withoutCourseTexts,
} from './course.ts';
import { linkedSkills, nextPart } from './goalParts.ts';
import { countGoal } from './progress.ts';
import { loopOf, setStep } from './skills.ts';
import type { Planner } from '../types.ts';

const TODAY = '2026-12-30';
const planner = cleanStart(examplePlanner(TODAY), TODAY);
const courseIn = (plan: Planner) => {
  const goal = plan.goals.find(({ id }) => isCourse(id));
  const tree = plan.trees.find(({ id }) => isCourse(id));
  if (!goal || !tree) throw new Error('no course');
  return { goal, tree };
};
const reread = (plan: Planner) => {
  const read = readPlanner(JSON.parse(planText(plan)));
  if (!read) throw new Error('not read');
  return read;
};

it('is a whole goal: 60 lessons, the interviews and the project', () => {
  const { goal, tree } = courseIn(planner);
  expect(linkedSkills(planner, goal)).toHaveLength(15);
  expect(countGoal(planner, goal)).toMatchObject({ done: 0, total: 80 });
  expect(nextPart(planner, goal)?.text).toBe('01. Python Core');
  expect(tree.skills.flatMap((one) => loopOf(one, tree.skills))).toEqual([]);
  expect(plannerError(planner)).toBeNull();
  expect(lostLinks(planner)).toBe(0);
});

it('is put into a plan that lacks it, and keeps its marks after that', () => {
  const old = { ...planner, goals: [], trees: [] };
  expect(courseIn(reread(old))).toEqual(courseIn(planner));
  const done = setStep(planner, 'python-ai-i1', 'python-ai-i1-1', true);
  const read = reread(done);
  expect(countGoal(read, courseIn(read).goal).done).toBe(1);
  expect(read.goals).toHaveLength(planner.goals.length);
});

it('is not taken for an entry of the user in the example', () => {
  expect(ownInExample(examplePlanner(TODAY)).entries).toBe(0);
});

it('is hidden from the view alone, the same one for the same plan', () => {
  const view = withoutCourse(planner);
  expect(view.goals.some(({ id }) => isCourse(id))).toBe(false);
  // Goals of the user may count on its skills.
  expect(view.trees).toBe(planner.trees);
  expect(withoutCourse(planner)).toBe(view);
  expect(courseIn(planner)).toBeTruthy();
});

it('is shown until it is hidden', () => {
  expect(courseStore.parse(null)).toEqual({ plan: true, texts: true });
  expect(courseStore.parse({ plan: false })).toEqual({
    plan: false,
    texts: true,
  });
});

it('links the first four Intermediate lessons in course order', () => {
  const core = 'python-ai-01-python-core-intermediate';
  const advanced = 'python-ai-02-advanced-python-intermediate';
  const asyncPython = 'python-ai-03-async-intermediate';
  const fastapi = 'python-ai-04-fastapi-intermediate';
  expect(courseText('python-ai-i1-1')).toBe(core);
  expect(courseText('python-ai-i1-2')).toBe(advanced);
  expect(courseText('python-ai-i1-3')).toBe(asyncPython);
  expect(courseText('python-ai-i1-4')).toBe(fastapi);
  const asyncOrder = courseTextOrder(asyncPython);
  expect(courseTextOrder(core)).toBeLessThan(courseTextOrder(advanced)!);
  expect(courseTextOrder(advanced)).toBeLessThan(asyncOrder!);
  expect(asyncOrder).toBeLessThan(courseTextOrder(fastapi)!);
});

it('links lessons 05 to 12 in order after FastAPI', () => {
  const lessons = {
    'python-ai-i1-5': 'python-ai-05-architecture-intermediate',
    'python-ai-i2-1': 'python-ai-06-sqlalchemy-intermediate',
    'python-ai-i2-2': 'python-ai-07-transactions-intermediate',
    'python-ai-i2-3': 'python-ai-08-authentication-intermediate',
    'python-ai-i2-4': 'python-ai-09-redis-intermediate',
    'python-ai-i2-5': 'python-ai-10-testing-docker-intermediate',
    'python-ai-i3-1': 'python-ai-11-llm-fundamentals-intermediate',
    'python-ai-i3-2': 'python-ai-12-llm-apis-intermediate',
  };
  const ids = Object.values(lessons);
  expect(Object.keys(lessons).map(courseText)).toEqual(ids);
  const order = ['python-ai-04-fastapi-intermediate', ...ids].map(
    (id) => courseTextOrder(id) ?? -1,
  );
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(order).not.toContain(-1);
});

it('hides the course texts but keeps the standalone Python Core intensive', () => {
  const docs = JSON.parse(
    readFileSync('public/library/manifest.json', 'utf8'),
  ) as { id: string; path: string }[];
  const { tree } = courseIn(planner);
  const links = [
    tree.id,
    ...tree.skills.flatMap(({ id, steps }) => [
      id,
      ...steps.map((step) => step.id),
    ]),
  ];
  const texts = links.map(courseText).filter((text) => text !== undefined);
  const all = docs.map(({ id }) => id);
  const left = withoutCourseTexts(docs).map(({ id }) => id);
  expect(texts).toContain('python-ai-program');
  expect(texts).not.toContain('python-core-001');
  expect(left).toContain('python-core-001');
  expect(texts.filter((id) => !all.includes(id))).toEqual([]);
  expect(texts.filter((id) => left.includes(id))).toEqual([]);
});
