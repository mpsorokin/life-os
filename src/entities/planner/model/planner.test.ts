import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from './data/example.ts';
import { workoutsInWeek } from './growth/gym.ts';
import { habitsOn, markOf, setMark } from './growth/habits.ts';
import { saveTask, shareOf, tasksOn, toggleTask } from './planner.ts';
import { findSkill, unlocksBy } from './growth/skills.ts';
import type { Planner } from './types.ts';

const TODAY = '2026-12-24'; // a Thursday
const planner = examplePlanner(TODAY);
const unlocksOn = (p: Planner, day: string) => unlocksBy(p, tasksOn(p, day));

const startedSkills = (p: Planner) =>
  p.trees
    .flatMap((tree) => tree.skills)
    .filter((skill) => skill.steps.some((step) => step.done))
    .map((skill) => skill.name);

describe('the example', () => {
  it('has a day with tasks, habits and skills to unlock', () => {
    expect(tasksOn(planner, TODAY).map((t) => t.id)).toEqual([
      'b',
      'c',
      'd',
      'e',
      'a',
    ]);
    expect(habitsOn(planner, TODAY)).toHaveLength(5);
    expect(Math.round((shareOf(planner, TODAY) ?? 0) * 100)).toBe(24);
    expect(workoutsInWeek(planner, TODAY)).toBe(1);
    expect(startedSkills(planner)).toContain('React');
    expect(unlocksOn(planner, TODAY).map((u) => [u.skill.id, u.opens])).toEqual(
      [
        ['arrays', ['Hash tables', 'Two pointers']],
        ['pullups', ['Weighted pull-ups']],
      ],
    );
  });

  it('is the same on every load', () => {
    expect(examplePlanner(TODAY)).toEqual(planner);
  });
});

describe('changes', () => {
  it('a task closes its skill step and opens it again', () => {
    const closed = toggleTask(planner, 'b');
    expect(findSkill(closed, 'arrays')?.steps[1]?.done).toBe(true);
    expect(unlocksOn(closed, TODAY).map((u) => u.skill.id)).toEqual([
      'pullups',
    ]);
    expect(toggleTask(closed, 'b')).toEqual(planner);
  });

  it('a habit mark never goes below zero and leaves the others alone', () => {
    const water = habitsOn(planner, TODAY).find((h) => h.id === 'water');
    if (!water) throw new Error('no habit');
    const more = setMark(planner, water, TODAY, 8);
    expect(markOf(more, water, TODAY)).toBe(8);
    expect(more.marks[TODAY]?.task).toBe(1);
    expect(markOf(setMark(planner, water, TODAY, -1), water, TODAY)).toBe(0);
  });

  it('there is one main task a day', () => {
    const task = { id: 'new', title: 'New', time: null, done: false };
    const next = saveTask(planner, {
      ...task,
      date: TODAY,
      dir: 'life',
      main: true,
    });
    expect(
      tasksOn(next, TODAY)
        .filter((t) => t.main)
        .map((t) => t.id),
    ).toEqual(['new']);
  });

  it('a clean start removes what is made up, but not the own', () => {
    const own = saveTask(planner, {
      id: '0b7e1c52-6a0f-4d1c-9a55-1f7f7c0c2f11',
      title: 'Mine',
      date: TODAY,
      time: null,
      dir: 'life',
      done: false,
    });
    const clean = cleanStart(own, TODAY);
    expect(clean.tasks.map((t) => t.title)).toEqual(['Mine']);
    expect(clean.habits).toHaveLength(5);
    expect(clean.workouts).toEqual([]);
    expect(startedSkills(clean)).toEqual([]);
    expect(clean.example).toBe(false);
  });
});
