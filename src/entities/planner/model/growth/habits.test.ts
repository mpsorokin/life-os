import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { applyRows, rowsBetween } from '../data/rows.ts';
import { plannerError } from '../data/check.ts';
import { dayTotal, habitShareOf } from '../planner.ts';
import type {
  Goal,
  Habit,
  HabitRule,
  HabitSource,
  Planner,
  Workout,
} from '../types.ts';
import { setWeight } from './bodyWeight.ts';
import { logFood, removeFood, repeatFood } from './food.ts';
import { finishWorkout, removeWorkout, saveWorkout } from './gym.ts';
import {
  addBreak,
  assignHabit,
  endBreak,
  factsOn,
  habitAmount,
  habitDates,
  habitPeriod,
  habitResult,
  habitWeek,
  habitsOn,
  isArchived,
  isHabitDone,
  linkHabit,
  ruleOn,
  ruleStarts,
  saveHabit,
  setMark,
  setWeekGoals,
  shortWeeks,
  withRule,
} from './habits.ts';
import { countGoal } from './progress.ts';
import { itemOf } from './sets.ts';

// Mondays: 2026-12-07, 14, 21, 28
const MONDAY = '2026-12-21';
const [TUE, THU, SAT, SUN] = [
  '2026-12-22',
  '2026-12-24',
  '2026-12-26',
  '2026-12-27',
] as const;
const empty: Planner = {
  ...cleanStart(examplePlanner(THU), THU),
  habits: [],
  trees: [],
};
const rule = (parts: Partial<HabitRule> = {}): HabitRule => ({
  from: '2026-12-01',
  days: [],
  perWeek: 3,
  target: 1,
  unit: null,
  source: 'manual',
  ...parts,
});
const habitOf = (parts: Partial<HabitRule> = {}): Habit => ({
  id: 'h',
  name: 'Any name',
  color: '#000',
  rules: [rule(parts)],
});
const planOf = (habit: Habit): Planner => saveHabit(empty, habit);
const known = (planner: Planner) => {
  const [habit] = planner.habits;
  if (!habit) throw new Error('no habit');
  return habit;
};
const weekOn = (planner: Planner, day: string, today: string = SUN) =>
  habitWeek(planner, known(planner), day, today);
const markAll = (planner: Planner, days: string[], value = 1) =>
  days.reduce((plan, day) => setMark(plan, { id: 'h' }, day, value), planner);
const workout = (id: string, date: string): Workout => ({
  id,
  date,
  name: 'Workout',
  done: false,
  items: [itemOf(`${id}-i`, 'Dips', [8])],
});
const train = (planner: Planner, ...list: [string, string][]) =>
  list.reduce(
    (plan, [id, date]) => finishWorkout(plan, workout(id, date)),
    planner,
  );
const goalOf = (parts: Record<string, unknown>): Goal => ({
  id: 'g',
  year: 2026,
  title: '',
  why: '',
  color: '',
  steps: [],
  progress: {
    kind: 'frequency',
    source: 'habit',
    habit: 'h',
    count: 'days',
    target: 100,
    from: '2026-12-01',
    to: null,
    ...parts,
  },
});

describe('amounts of a day', () => {
  it('water in part is half a day, as before', () => {
    const water = habitOf({
      perWeek: undefined,
      days: [1, 2, 3, 4, 5, 6, 7],
      target: 8,
    });
    expect(dayTotal(markAll(planOf(water), [THU], 4), THU)).toEqual({
      done: 0.5,
      total: 1,
    });
  });

  it('a day of a goal of the week counts only in full, and once', () => {
    const start = planOf(habitOf({ target: 20, unit: 'minutes' }));
    const part = markAll(start, [THU], 15);
    expect(weekOn(part, THU)?.done).toBe(0);
    expect(habitShareOf(part, known(part), THU)).toBe(0.75);
    const done = markAll(start, [THU], 20);
    expect(weekOn(done, THU)?.done).toBe(1);
    expect(weekOn(markAll(start, [THU], 40), THU)?.done).toBe(1);
    // It asks nothing of the day itself.
    expect(dayTotal(done, THU)).toEqual({ done: 0, total: 0 });
    const planned = assignHabit(done, 'h', THU, true);
    expect(dayTotal(planned, THU)).toEqual({ done: 1, total: 1 });
    expect(weekOn(planned, THU)?.done).toBe(1);
    const back = assignHabit(planned, 'h', THU, false);
    expect(back.habitDays).toEqual({});
    expect(habitAmount(back, known(back), THU)).toBe(20);
  });

  it('may have more days than the goal', () => {
    const planner = markAll(planOf(habitOf()), [MONDAY, TUE, THU, SAT]);
    expect(weekOn(planner, THU)).toMatchObject({ done: 4, goal: 3, left: 0 });
  });
});

describe('the journal of the gym', () => {
  const start = planOf(habitOf({ source: 'gym' }));
  const three = train(start, ['a', TUE], ['b', TUE], ['c', SAT]);

  it('three workouts on two days are two days of three', () => {
    expect(three.marks).toEqual({});
    expect(weekOn(three, SAT, SAT)).toMatchObject({
      done: 2,
      goal: 3,
      left: 1,
    });
    const count = (parts: Record<string, unknown>) =>
      countGoal(three, goalOf(parts)).done;
    expect(count({ source: 'workouts', count: 'events' })).toBe(3);
    expect(count({})).toBe(2);
    expect(count({ count: 'events' })).toBe(2);
    expect(count({ from: THU })).toBe(1);
  });

  it('finishing again and another name change nothing', () => {
    const again = finishWorkout(three, workout('a', TUE));
    const renamed = saveHabit(again, { ...known(again), name: 'Zal' });
    expect(weekOn(renamed, SAT)?.done).toBe(2);
  });

  it('a plan and an unfinished workout do not count', () => {
    const open = saveWorkout(start, workout('a', TUE));
    expect(factsOn(open, 'gym', TUE)).toEqual([]);
    expect(isHabitDone(open, known(open), TUE)).toBe(false);
  });

  it('the day goes with its last workout, a mark stays', () => {
    const isDone = (planner: Planner) =>
      isHabitDone(planner, known(planner), TUE);
    const one = removeWorkout(three, 'a');
    const none = removeWorkout(one, 'b');
    expect([isDone(one), isDone(none)]).toEqual([true, false]);
    const marked = removeWorkout(
      removeWorkout(markAll(three, [TUE]), 'a'),
      'b',
    );
    expect(isDone(marked)).toBe(true);
    // Next to a workout a mark is not one more, and taking it away leaves the workout.
    const both = markAll(three, [TUE]);
    expect(habitAmount(both, known(both), TUE)).toBe(1);
    expect(isDone(markAll(both, [TUE], 0))).toBe(true);
  });

  it('a moved workout changes both of its days', () => {
    const moved = saveWorkout(train(start, ['a', TUE]), {
      ...workout('a', THU),
      done: true,
    });
    expect(habitDates(moved, known(moved))).toEqual([THU]);
  });

  it('counts by the rule of the day only', () => {
    const later = planOf(linkHabit(habitOf(), 'gym', THU));
    const trained = train(later, ['a', '2026-12-15'], ['b', TUE], ['c', SAT]);
    // A goal of the week changes on a Monday.
    expect(habitDates(trained, known(trained))).toEqual([TUE, SAT]);
  });
});

describe('the other journals', () => {
  it('a corrected weight is still one day', () => {
    const start = planOf(
      habitOf({ source: 'weight', perWeek: undefined, days: [1, 3, 5] }),
    );
    const day = MONDAY;
    const isDone = (planner: Planner) =>
      isHabitDone(planner, known(planner), day);
    const fixed = setWeight(setWeight(start, day, 82), day, 84);
    expect(isDone(fixed)).toBe(true);
    expect(habitDates(fixed, known(fixed))).toEqual([day]);
    expect(isDone(setWeight(fixed, day, null))).toBe(false);
  });

  it('entries of food make one day, until the last one is gone', () => {
    const start = planOf(habitOf({ source: 'nutrition' }));
    const label = { kcal: 100, protein: 1, fat: 1, carbs: 1 };
    const product = { id: 'p', name: 'Rice', per100: label };
    const one = logFood(start, { id: '1', day: TUE, grams: 100 }, product);
    const two = repeatFood(one, '1', { id: '2', day: TUE });
    const dates = (planner: Planner) => habitDates(planner, known(planner));
    expect(dates(two)).toEqual([TUE]);
    expect(dates(removeFood(two, '1'))).toEqual([TUE]);
    expect(dates(removeFood(removeFood(two, '1'), '2'))).toEqual([]);
  });
});

describe('a longer period', () => {
  const [first, second] = ['2026-12-07', '2026-12-14'];
  const range = { from: first, to: '2026-12-20' };
  const planner = markAll(planOf(habitOf()), [
    ...[first, '2026-12-08', '2026-12-09', '2026-12-10'],
    ...[second, '2026-12-15'],
  ]);

  it('an extra day of one week does not make up for another', () => {
    const period = habitPeriod(planner, known(planner), range, THU);
    expect(period.weekly).toEqual({ done: 5, total: 6, weeks: 2 });
    expect(period.days).toBe(6);
  });

  it('a week of a pause adds nothing', () => {
    const paused = saveHabit(
      planner,
      addBreak(known(planner), {
        kind: 'pause',
        from: second,
        to: '2026-12-20',
      }),
    );
    expect(habitPeriod(paused, known(paused), range, THU).weekly).toEqual({
      done: 3,
      total: 3,
      weeks: 1,
    });
  });

  it('without a whole week there is only the number of days', () => {
    const part = { from: '2026-12-08', to: '2026-12-18' };
    const period = habitPeriod(planner, known(planner), part, THU);
    expect(period.weekly.weeks).toBe(0);
    expect(period.days).toBe(5);
    expect(period.current).toBeNull();
  });

  it('the week that goes on stands apart, over the end of a year too', () => {
    const today = '2027-01-02';
    const year = markAll(planOf(habitOf()), ['2026-12-31', '2027-01-01']);
    const period = habitPeriod(
      year,
      known(year),
      { from: MONDAY, to: today },
      today,
    );
    expect(period.weekly).toEqual({ done: 0, total: 3, weeks: 1 });
    expect(period.current).toMatchObject({ monday: '2026-12-28', done: 2 });
  });
});

describe('rules, pauses and the archive', () => {
  it('a new goal of the week starts on Monday and leaves the past alone', () => {
    const habit = habitOf();
    expect(ruleStarts(habit, 4, THU)).toEqual({
      now: MONDAY,
      next: '2026-12-28',
      weekly: true,
    });
    const next = withRule(habit, rule({ from: '2026-12-28', perWeek: 4 }));
    const planner = planOf(next);
    expect(weekOn(planner, THU)?.goal).toBe(3);
    expect(weekOn(planner, '2026-12-30')?.goal).toBe(4);
    expect(ruleOn(next, '2026-11-30')).toBeUndefined();
  });

  it('never has two goals in a week, whatever is stored', () => {
    const planner = planOf(
      withRule(habitOf(), rule({ from: THU, perWeek: 5 })),
    );
    expect(weekOn(planner, SAT)?.goal).toBe(3);
  });

  it('a short week can have a smaller goal', () => {
    const paused = addBreak(habitOf(), {
      kind: 'pause',
      from: MONDAY,
      to: '2026-12-25',
    });
    const planner = planOf(paused);
    expect(weekOn(planner, THU)).toMatchObject({ goal: 3, offer: 2 });
    expect(shortWeeks(planner, paused, THU)).toHaveLength(1);
    const agreed = planOf(setWeekGoals(paused, { [MONDAY]: 2 }));
    expect(weekOn(agreed, THU)).toMatchObject({ goal: 2, offer: null });
    // The week is whole again when the pause is gone.
    const back = planOf({ ...known(agreed), breaks: [] });
    expect(weekOn(back, THU)?.goal).toBe(3);
  });

  it('says when there are fewer days than there is to do', () => {
    expect(weekOn(planOf(habitOf()), SUN, SAT)).toMatchObject({
      left: 3,
      daysLeft: 2,
    });
  });

  it('a pause ends earlier, and one ahead goes away', () => {
    const pause = { kind: 'pause', from: TUE, to: SUN } as const;
    const paused = addBreak(habitOf(), pause);
    expect(endBreak(paused, pause, THU).breaks).toEqual([
      { ...pause, to: '2026-12-23' },
    ]);
    expect(endBreak(paused, pause, MONDAY).breaks).toEqual([]);
  });

  it('the archive asks for nothing, keeps the past and fills no gap', () => {
    const daily = habitOf({ perWeek: undefined, days: [1, 2, 3, 4, 5, 6, 7] });
    const archive = { kind: 'archive', from: MONDAY, to: null } as const;
    const away = addBreak(daily, archive);
    const planner = markAll(planOf(away), ['2026-12-14']);
    expect(isArchived(away, THU)).toBe(true);
    expect(habitsOn(planner, THU)).toEqual([]);
    expect(habitResult(planner, away, '2026-12-14', THU)).toMatchObject({
      done: 1,
      total: 7,
    });
    const back = endBreak(away, archive, SAT);
    expect(isArchived(back, SAT)).toBe(false);
    expect(
      habitPeriod(planOf(back), back, { from: MONDAY, to: SUN }, SUN).fixed
        .total,
    ).toBe(2);
  });

  it('a planned day does nothing during a pause', () => {
    const planner = assignHabit(planOf(habitOf()), 'h', THU, true);
    const paused = saveHabit(
      planner,
      addBreak(known(planner), { kind: 'pause', from: THU, to: THU }),
    );
    expect(dayTotal(planner, THU).total).toBe(1);
    expect(dayTotal(paused, THU).total).toBe(0);
  });

  it('a mark before the start moves the start', () => {
    const planner = markAll(planOf(habitOf({ from: THU })), [TUE]);
    expect(known(planner).rules[0]?.from).toBe(TUE);
  });
});

it('is stored by rows and passes the check', () => {
  const before = planOf(habitOf());
  const after = assignHabit(
    saveHabit(
      before,
      setWeekGoals(
        addBreak(linkHabit(habitOf(), 'gym', THU), {
          kind: 'archive',
          from: SAT,
          to: null,
        }),
        { [MONDAY]: 2 },
      ),
    ),
    'h',
    TUE,
    true,
  );
  const changes = rowsBetween(before, after);
  const next = applyRows(before, changes);
  expect(next).toEqual(after);
  expect(applyRows(next, changes)).toEqual(after);
  expect(applyRows(after, rowsBetween(after, before))).toEqual(before);
  expect(plannerError(after)).toBeNull();
  const spoiled = (parts: Record<string, unknown>) =>
    plannerError({
      ...before,
      habits: [{ ...known(before), ...parts }],
    });
  for (const rules of [[], [rule({ perWeek: 8 })], [rule(), rule()]])
    expect(spoiled({ rules })).toContain('“rules”');
  expect(spoiled({ rules: [rule({ source: 'x' as HabitSource })] })).toContain(
    '“rules”',
  );
  expect(
    spoiled({ breaks: [{ kind: 'pause', from: SAT, to: TUE }] }),
  ).toContain('“breaks”');
  expect(spoiled({ weekGoals: { [TUE]: 2 } })).toContain('“weekGoals”');
});
