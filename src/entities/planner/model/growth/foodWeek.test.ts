import { describe, expect, it } from 'vitest';
import { examplePlanner } from '../data/example.ts';
import type { Ingredient, Planner } from '../types.ts';
import { logFood } from './food.ts';
import {
  NO_TARGETS,
  removeTargets,
  setTargets,
  targetChanges,
  targetsOn,
} from './foodTargets.ts';
import { foodWeek } from './foodWeek.ts';

const MONDAY = '2026-12-14';
const NEXT = '2026-12-21';
const TODAY = '2026-12-24'; // a Thursday
const empty = examplePlanner(TODAY);
const bar: Ingredient = {
  id: 'bar',
  name: 'Bar',
  per100: { kcal: 200, protein: 10, fat: 8, carbs: 22 },
};
const eat = (planner: Planner, day: string, grams: number) =>
  logFood(planner, { id: `${day}:${grams}`, day, grams }, bar);

describe('a week', () => {
  it('counts the average over the days with entries', () => {
    const planner = eat(
      eat(eat(empty, '2026-12-15', 200), '2026-12-17', 100),
      '2026-12-17',
      200,
    );
    const week = foodWeek(planner, '2026-12-18', TODAY);
    expect(week).toMatchObject({
      total: { kcal: 1000 },
      average: { kcal: 500, protein: 25 },
      recorded: 2,
      empty: 5,
    });
    expect(week.days.map(({ total }) => total?.kcal ?? null)).toEqual([
      ...[null, 400, null, 600, null, null, null],
    ]);
  });

  it('tells a day that is ahead from one without entries', () => {
    const week = foodWeek(eat(empty, NEXT, 100), TODAY, TODAY);
    expect(week).toMatchObject({ recorded: 1, empty: 3 });
  });

  it('has no average without entries, and an entry of nothing is an entry', () => {
    expect(foodWeek(empty, TODAY, TODAY).average).toBeNull();
    const water = {
      ...{ id: 'w', name: 'Water' },
      per100: { kcal: 0, protein: 0, fat: 0, carbs: 0 },
    };
    const planner = logFood(empty, { id: 'x', day: TODAY, grams: 5 }, water);
    expect(foodWeek(planner, TODAY, TODAY)).toMatchObject({
      average: { kcal: 0 },
      recorded: 1,
    });
  });
});

describe('targets', () => {
  const first = { ...NO_TARGETS, kcal: 2000 };
  const second = { ...NO_TARGETS, kcal: 1800, protein: 120 };
  const both = setTargets(setTargets(empty, NEXT, second), MONDAY, first);

  it('hold from their day until the next change', () => {
    expect(targetsOn(both, '2026-12-13')).toBe(NO_TARGETS);
    expect(targetsOn(both, MONDAY)).toBe(first);
    expect(targetsOn(both, '2026-12-20')).toBe(first);
    expect(targetsOn(both, TODAY)).toBe(second);
    expect(targetChanges(both).map(([day]) => day)).toEqual([NEXT, MONDAY]);
    const kcal = (day: string) =>
      foodWeek(both, day, TODAY).days.map(({ targets }) => targets.kcal);
    expect(kcal(MONDAY)).toEqual(Array(7).fill(2000));
    expect(kcal(TODAY)).toEqual(Array(7).fill(1800));
  });

  it('can end and be taken back', () => {
    const ended = setTargets(both, NEXT, NO_TARGETS);
    expect(targetsOn(ended, TODAY).kcal).toBeNull();
    expect(targetsOn(removeTargets(ended, NEXT), TODAY)).toBe(first);
  });
});
