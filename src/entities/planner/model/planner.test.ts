import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from './example.ts';
import { workoutsInWeek } from './gym.ts';
import {
  habitsOn,
  markOf,
  saveTask,
  setMark,
  shareOf,
  tasksOn,
  toggleTask,
} from './planner.ts';
import { findSkill, startedSkills, unlocksBy } from './skills.ts';
import type { Planner } from './types.ts';

const TODAY = '2026-12-24'; // a Thursday, as in the prototype screenshots
const planner = examplePlanner(TODAY);
const unlocksOn = (p: Planner, day: string) => unlocksBy(p, tasksOn(p, day));

describe('пример', () => {
  it('совпадает со снимком прототипа', () => {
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
        ['arrays', ['Хеш-таблицы', 'Два указателя']],
        ['pullups', ['С весом']],
      ],
    );
  });

  it('одинаков при каждой загрузке', () => {
    expect(examplePlanner(TODAY)).toEqual(planner);
  });
});

describe('правки', () => {
  it('дело закрывает шаг навыка и возвращает его обратно', () => {
    const closed = toggleTask(planner, 'b');
    expect(findSkill(closed, 'arrays')?.steps[1]?.done).toBe(true);
    expect(unlocksOn(closed, TODAY).map((u) => u.skill.id)).toEqual([
      'pullups',
    ]);
    expect(toggleTask(closed, 'b')).toEqual(planner);
  });

  it('отметка привычки не уходит ниже нуля и не трогает другие', () => {
    const water = habitsOn(planner, TODAY).find((h) => h.id === 'water');
    if (!water) throw new Error('нет привычки');
    const more = setMark(planner, water, TODAY, 8);
    expect(markOf(more, water, TODAY)).toBe(8);
    expect(more.marks[TODAY]?.task).toBe(1);
    expect(markOf(setMark(planner, water, TODAY, -1), water, TODAY)).toBe(0);
  });

  it('главное дело на день одно', () => {
    const task = { id: 'new', title: 'Новое', time: null, done: false };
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

  it('чистый старт убирает вымысел, но не своё', () => {
    const own = saveTask(planner, {
      id: '0b7e1c52-6a0f-4d1c-9a55-1f7f7c0c2f11',
      title: 'Моё',
      date: TODAY,
      time: null,
      dir: 'life',
      done: false,
    });
    const clean = cleanStart(own, TODAY);
    expect(clean.tasks.map((t) => t.title)).toEqual(['Моё']);
    expect(clean.habits).toHaveLength(5);
    expect(clean.workouts).toEqual([]);
    expect(startedSkills(clean)).toEqual([]);
    expect(clean.example).toBe(false);
  });
});
