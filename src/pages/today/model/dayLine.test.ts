import { expect, it } from 'vitest';
import { examplePlanner, tasksOn } from '@/entities/planner/index.ts';
import { layoutDayLine } from './dayLine.ts';

const TODAY = '2026-12-24';
const tasks = tasksOn(examplePlanner(TODAY), TODAY);
const at = (h: number, m = 0) => new Date(2026, 11, 24, h, m);

it('показывает текущее время и следующее дело', () => {
  const line = layoutDayLine(tasks, at(15), true);
  expect(line.now).toBe(0.5); // середина между 8 и 22
  expect(line.next?.time).toBe('16:00');
  expect(line.events.map((e) => e.below)).toEqual([false, true, false, true]);
});

it('ночью и в другой день метки «сейчас» нет', () => {
  expect(layoutDayLine(tasks, at(23, 30), true)).toMatchObject({
    now: null,
    past: 1,
    next: undefined,
  });
  expect(layoutDayLine(tasks, at(6), true).past).toBe(0);
  expect(layoutDayLine(tasks, at(15), false)).toMatchObject({
    now: null,
    past: 0,
    next: undefined,
  });
});

it('растягивается ради раннего дела', () => {
  const early = tasks.map((t) => (t.id === 'a' ? { ...t, time: '05:30' } : t));
  const line = layoutDayLine(early, at(12), true);
  expect(line.hours[0]?.label).toBe('5:00');
  expect(line.events[0]?.at).toBeGreaterThan(0);
});
