import { describe, expect, it } from 'vitest';
import { emptyPlanner, examplePlanner } from './example.ts';
import {
  habitsOn,
  isEmpty,
  markOf,
  setMark,
  shareOf,
  startedSkills,
  tasksOn,
  toggleTask,
  unlocksOn,
  workoutsInWeek,
} from './planner.ts';

const TODAY = '2026-12-24'; // четверг, как на снимках прототипа
const planner = examplePlanner(TODAY);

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
    expect(closed.steps.arrays?.[1]).toBe(true);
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

  it('пустой планер ничего не считает', () => {
    expect(isEmpty(emptyPlanner())).toBe(true);
    expect(shareOf(emptyPlanner(), TODAY)).toBeNull();
    expect(unlocksOn(emptyPlanner(), TODAY)).toEqual([]);
  });
});
