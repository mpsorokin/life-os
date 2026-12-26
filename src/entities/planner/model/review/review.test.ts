import { describe, expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { eventsBetween, type PlanChange } from '../data/history.ts';
import { saveHabit, setMark } from '../growth/habits.ts';
import { removeTask, saveTask, tasksOn, toggleTask } from '../planner.ts';
import { pinTask, prioritiesOf } from '../tasks/priorities.ts';
import { findTask, repeatTask } from '../tasks/repeats.ts';
import { placeTask } from '../tasks/schedule.ts';
import type { Goal, Habit, Planner, Task } from '../types.ts';
import {
  applyReview,
  changeReview,
  chooseFor,
  dropReview,
  finishReview,
  fullDays,
  goalWeek,
  isIdle,
  nextWeek,
  planNext,
  repeatTwin,
  reviewNow,
  reviewOf,
  reviewOutcome,
  reviewRows,
  startReview,
  targetsFor,
  unplanNext,
} from './review.ts';
import { isEmptyWeek, reviewWeek, weekResult } from './week.ts';

const MONDAY = '2027-01-11';
const NEXT = '2027-01-18'; // the Monday after, when the review is made
const AT = new Date(2027, 0, 18, 9).getTime();
const empty: Planner = {
  ...cleanStart(examplePlanner(MONDAY), MONDAY),
  habits: [],
  trees: [],
};
const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  date: '2027-01-12',
  time: null,
  dir: 'life',
  done: false,
  ...extra,
});
const planOf = (...tasks: Task[]): Planner => ({ ...empty, tasks });

// A plan with the history of its changes. The ids of the example (a, b…) leave none.
function live(start: Planner, since = '2026-12-01') {
  let planner = start;
  const changes: PlanChange[] = [
    { id: 'first', at: 0, day: since, where: '', events: [] },
  ];
  return {
    changes,
    get planner() {
      return planner;
    },
    on(day: string, change: (planner: Planner) => Planner) {
      const after = change(planner);
      const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
      changes.push({
        id: `c${changes.length}`,
        at: new Date(y, m - 1, d, 12).getTime() + changes.length,
        day,
        where: '',
        events: eventsBetween(planner, after),
      });
      planner = after;
    },
  };
}
const begin = (planner: Planner, changes: PlanChange[] | null = null) =>
  startReview(planner, changes, MONDAY, AT);
const draft = (planner: Planner) => {
  const review = reviewOf(planner, MONDAY);
  if (!review) throw new Error('No review');
  return review;
};
const finished = (planner: Planner) => finishReview(planner, MONDAY, AT);
const inbox = { date: null, time: null };

describe('the week of a review', () => {
  it('is the same on Sunday and on the next Monday', () => {
    expect(reviewWeek('2027-01-17')).toBe(MONDAY);
    expect(reviewWeek('2027-01-18')).toBe(MONDAY);
    expect(reviewWeek('2027-01-23')).toBe(MONDAY);
    expect(reviewWeek('2027-01-24')).toBe(NEXT);
  });

  it('is followed by a week that has not passed', () => {
    expect(nextWeek(MONDAY, '2027-01-17')).toBe(NEXT);
    expect(nextWeek(MONDAY, '2027-02-10')).toBe('2027-02-08');
  });
});

describe('what a week came to', () => {
  it('counts tasks of days, of the week and repeats, not deadlines', () => {
    const daily = repeatTask(
      planOf(
        task('done', { done: true }),
        task('week', { date: null, week: MONDAY }),
        task('due', { date: null, due: { date: '2027-01-13', time: null } }),
        task('other', { date: '2027-01-19' }),
      ),
      task('daily', { date: '2027-01-15' }),
      { unit: 'day', every: 1 },
      null,
      'daily',
    );
    // Friday, Saturday and Sunday of the repeating one
    expect(weekResult(daily, null, MONDAY, NEXT).tasks).toEqual({
      done: 1,
      total: 5,
    });
  });

  it('does not get better when a task is moved away', () => {
    const plan = live(
      planOf(task('own-a', { done: true }), task('own-b'), task('own-c')),
    );
    plan.on('2027-01-14', (p) =>
      placeTask(p, 'own-b', { date: '2027-01-20', time: null }),
    );
    plan.on('2027-01-15', (p) => placeTask(p, 'own-c', inbox));
    const tasks = () =>
      weekResult(plan.planner, plan.changes, MONDAY, NEXT).tasks;
    expect(tasks()).toEqual({ done: 1, total: 3 });
    // Done ahead of its new day, but still in the week
    plan.on('2027-01-16', (p) => toggleTask(p, 'own-b'));
    expect(tasks()).toEqual({ done: 2, total: 3 });
    plan.on('2027-01-16', (p) => removeTask(p, 'own-c'));
    expect(tasks()).toEqual({ done: 2, total: 2 });
  });

  it('forgets a move that was made before the week or taken back', () => {
    const plan = live(planOf(task('own-a'), task('own-b'), task('own-c')));
    const away = { date: '2027-01-20', time: null };
    plan.on('2027-01-08', (p) => placeTask(p, 'own-a', away));
    plan.on('2027-01-14', (p) => placeTask(p, 'own-b', away));
    plan.on('2027-01-14', (p) =>
      placeTask(p, 'own-b', { date: '2027-01-13', time: null }),
    );
    expect(
      weekResult(plan.planner, plan.changes, MONDAY, NEXT).tasks.total,
    ).toBe(2);
  });

  it('counts habits only on their days, up to today', () => {
    const habit: Habit = {
      id: 'h',
      name: 'h',
      color: '',
      rules: [
        {
          from: '2027-01-12',
          days: [1, 2, 6],
          target: 2,
          unit: null,
          source: 'manual',
        },
      ],
    };
    const planner = setMark(saveHabit(empty, habit), habit, '2027-01-12', 1);
    const habits = (today: string) =>
      weekResult(planner, null, MONDAY, today).habits;
    expect(habits('2027-01-14')).toEqual({ done: 0.5, total: 1 });
    expect(habits(NEXT)).toEqual({ done: 0.5, total: 2 });
  });

  it('follows a corrected habit until the review is finished', () => {
    const habit: Habit = {
      id: 'h',
      name: 'h',
      color: '',
      rules: [
        {
          ...{ from: '2027-01-01', days: [], perWeek: 3, target: 1 },
          ...{ unit: null, source: 'manual' },
        },
      ],
    };
    const start = setMark(saveHabit(empty, habit), habit, '2027-01-12', 1);
    const draft = startReview(start, null, MONDAY, AT);
    const review = (planner: Planner) => {
      const found = reviewOf(planner, MONDAY);
      if (!found) throw new Error('no review');
      return reviewNow(planner, found).result;
    };
    expect(review(draft).weekly).toEqual({ done: 1, total: 3 });
    const more = setMark(draft, habit, '2027-01-13', 1);
    expect(review(more).weekly).toEqual({ done: 2, total: 3 });
    const finished = finishReview(more, MONDAY, AT);
    const later = setMark(finished, habit, '2027-01-14', 1);
    expect(review(later).weekly).toEqual({ done: 2, total: 3 });
    expect(review(later).each).toEqual([
      { id: 'h', name: 'h', done: 2, total: 3, weekly: true },
    ]);
    expect(plannerError(later)).toBeNull();
  });

  it('says when the history does not cover the week', () => {
    const result = (since?: string) =>
      weekResult(
        empty,
        since ? live(empty, since).changes : null,
        MONDAY,
        NEXT,
      );
    expect(result()).toMatchObject({ partial: true, steps: null });
    expect(result('2027-01-13')).toMatchObject({ partial: true, steps: 0 });
    expect(result('2027-01-18')).toMatchObject({ partial: true, steps: null });
    expect(result('2027-01-11').partial).toBeUndefined();
    expect(isEmptyWeek(result())).toBe(true);
  });
});

describe('a review', () => {
  // 24 of 31 done, seven are left
  const week = planOf(
    ...Array.from({ length: 31 }, (_, i) => task(`t${i}`, { done: i < 24 })),
  );
  const open = Array.from({ length: 7 }, (_, i) => `t${i + 24}`);

  it('keeps 24 of 31 after the seven were moved', () => {
    let planner = chooseFor(begin(week), MONDAY, open, 'next');
    expect(planner.tasks).toBe(week.tasks); // nothing has moved yet
    planner = finished(planner);
    expect(planner.tasks.filter((t) => t.week === NEXT)).toHaveLength(7);
    expect(draft(planner).result.tasks).toEqual({ done: 24, total: 31 });
    expect(draft(planner).finished).toMatchObject({ at: AT, next: NEXT });
    // The next review compares with what was put aside.
    const later = startReview(planner, null, NEXT, AT + 7 * 864e5);
    expect(reviewOf(later, NEXT)?.before.tasks).toEqual({
      done: 24,
      total: 31,
    });
    expect(plannerError(JSON.parse(JSON.stringify(later)) as Planner)).toBe(
      null,
    );
  });

  it('starts once, finishes once and can be dropped as a draft', () => {
    const started = begin(week);
    expect(startReview(started, null, MONDAY, AT + 1)).toBe(started);
    expect(dropReview(started, MONDAY)).toEqual(week);
    const planner = finished(chooseFor(started, MONDAY, ['t24'], 'done'));
    expect(finished(planner)).toBe(planner);
    expect(chooseFor(planner, MONDAY, ['t25'], 'done')).toEqual(planner);
    expect(dropReview(planner, MONDAY)).toEqual(planner);
    // Closed while sorting out: it does not count for the week.
    expect(draft(planner).result.tasks.done).toBe(24);
    expect(draft(planner).finished?.outcome.done).toEqual([{ title: 't24' }]);
  });

  it('does what was chosen for each task', () => {
    let planner = begin(week);
    planner = chooseFor(planner, MONDAY, ['t24'], 'next');
    planner = chooseFor(planner, MONDAY, ['t25'], 'day', '2027-01-20');
    planner = chooseFor(planner, MONDAY, ['t26'], 'inbox');
    planner = chooseFor(planner, MONDAY, ['t27'], 'someday');
    planner = chooseFor(planner, MONDAY, ['t28'], 'done');
    planner = chooseFor(planner, MONDAY, ['t29'], 'leave');
    expect(reviewOutcome(planner, draft(planner), NEXT)).toMatchObject({
      moved: [{ title: 't24' }, { title: 't25', date: '2027-01-20' }],
      inbox: [{ title: 't26' }],
      someday: [{ title: 't27' }],
      done: [{ title: 't28' }],
      left: [{ title: 't29' }, { title: 't30' }],
    });
    const after = finished(planner);
    expect(findTask(after, 't24')).toMatchObject({ date: null, week: NEXT });
    expect(findTask(after, 't25')).toMatchObject({ date: '2027-01-20' });
    expect(findTask(after, 't27')).toMatchObject({ someday: true });
    expect(findTask(after, 't28')?.done).toBe(true);
    expect(findTask(after, 't29')?.date).toBe('2027-01-12');
  });

  it('asks again when a task has changed since the choice', () => {
    const planner = chooseFor(begin(week), MONDAY, ['t24', 't25'], 'next');
    const other = toggleTask(planner, 't24'); // on another device
    const row = () =>
      reviewRows(other, draft(other), NEXT).find(({ was }) => was.id === 't24');
    expect(row()).toMatchObject({ changed: true, problem: 'changed' });
    expect(finished(other)).toBe(other);
    expect(targetsFor(other, findTask(other, 't24'))).toEqual(['leave']);
    const settled = finished(chooseFor(other, MONDAY, ['t24'], 'leave'));
    expect(draft(settled).finished?.outcome).toMatchObject({
      moved: [{ title: 't25' }],
      closed: [{ title: 't24' }],
    });
    // Without a choice there is nothing to ask about.
    const gone = removeTask(planner, 't26');
    expect(draft(finished(gone)).finished).toBeDefined();
  });

  it('does not take a day that has passed or is not there', () => {
    for (const day of ['2027-01-17', '']) {
      const planner = chooseFor(begin(week), MONDAY, ['t24'], 'day', day);
      const [row] = reviewRows(planner, draft(planner), NEXT);
      expect(row?.problem).toBe('day');
      expect(finished(planner)).toBe(planner);
    }
  });

  it('goes straight to the next week when there is nothing to look at', () => {
    expect(draft(begin(empty)).step).toBe('next');
    expect(draft(begin(week)).step).toBe('results');
  });

  it('warns about a day that holds too much', () => {
    const planner = chooseFor(
      begin(week),
      MONDAY,
      open.slice(0, 3),
      'day',
      '2027-01-20',
    );
    const after = applyReview(planner, draft(planner), NEXT);
    expect(fullDays(after, draft(planner), NEXT, 120)).toEqual([
      { day: '2027-01-20', count: 3, minutes: 180 },
    ]);
    expect(fullDays(after, draft(planner), NEXT, 180)).toEqual([]);
  });
});

describe('a repeating task', () => {
  const weekly = repeatTask(
    empty,
    task('call'),
    { unit: 'week', every: 1 },
    null,
    'call',
  );
  const id = 'call@2027-01-12';

  it('moves alone, and the same one next week is noticed', () => {
    const planner = chooseFor(begin(weekly), MONDAY, [id], 'next');
    const after = applyReview(planner, draft(planner), NEXT);
    expect(repeatTwin(planner, after, id)?.id).toBe('call@2027-01-19');
    const done = finished(planner);
    expect(done.repeats).toEqual(weekly.repeats);
    expect(findTask(done, id)).toMatchObject({ week: NEXT, date: null });
    for (const day of ['2027-01-19', '2027-01-26'])
      expect(tasksOn(done, day)).toMatchObject([{ id: `call@${day}` }]);
  });

  it('can be skipped, the others stay', () => {
    const planner = finished(chooseFor(begin(weekly), MONDAY, [id], 'skip'));
    expect(findTask(planner, id)).toBeUndefined();
    expect(tasksOn(planner, '2027-01-19')).toHaveLength(1);
    expect(draft(planner).result.tasks).toEqual({ done: 0, total: 1 });
    // A plain task has nothing to skip.
    const plain = begin(planOf(task('a')));
    expect(chooseFor(plain, MONDAY, ['a'], 'skip')).toEqual(plain);
  });
});

describe('the plan of the next week', () => {
  const goal: Goal = {
    id: 'goal',
    year: 2027,
    title: 'Goal',
    why: '',
    color: '',
    steps: [
      { id: 's1', text: 'First', month: null, done: false },
      { id: 's2', text: 'Second', month: null, done: false },
    ],
    milestones: [
      { id: 'm', title: 'M', date: '2027-01-10', criterion: '', steps: [] },
    ],
  };
  const link = { kind: 'goal' as const, owner: 'goal', step: 's1' };
  const start: Planner = {
    ...planOf(task('left'), task('soon', { date: '2027-01-21' })),
    goals: [goal],
  };
  const withTop = (planner: Planner, top: string[]) =>
    changeReview(planner, MONDAY, () => ({ top }));

  it('makes one task for a step and sets the top three', () => {
    let planner = pinTask(begin(start), NEXT, 'soon');
    planner = planNext(planner, MONDAY, { id: 'made', link });
    planner = planNext(planner, MONDAY, { id: 'left' });
    planner = withTop(planner, ['made', 'left', 'soon']);
    expect(draft(planner).choices.left?.to).toBe('next');
    expect(findTask(planner, 'made')).toBeUndefined();
    const after = finished(planner);
    expect(prioritiesOf(after, NEXT).map((t) => t.id)).toEqual([
      'made',
      'left',
      'soon',
    ]);
    expect(findTask(after, 'made')).toMatchObject({
      title: 'First',
      week: NEXT,
      goal: { goal: 'goal', step: 's1' },
    });
    expect(findTask(after, 'soon')?.date).toBe('2027-01-21');
    expect(draft(after).finished?.outcome).toMatchObject({
      added: [{ title: 'First' }],
      moved: [{ title: 'left' }],
      pinned: [{ title: 'First' }, { title: 'left' }],
    });
  });

  it('uses the task that a step has got meanwhile', () => {
    let planner = planNext(begin(start), MONDAY, { id: 'made', link });
    planner = withTop(planner, ['made']);
    planner = saveTask(
      planner,
      task('theirs', { date: null, goal: { goal: 'goal', step: 's1' } }),
    );
    const after = finished(planner);
    expect(findTask(after, 'made')).toBeUndefined();
    expect(prioritiesOf(after, NEXT)).toMatchObject([
      { id: 'theirs', week: NEXT },
    ]);
  });

  it('puts a step on a day or takes it back', () => {
    const day = '2027-01-22';
    let planner = planNext(begin(start), MONDAY, { id: 'made', link });
    planner = planNext(planner, MONDAY, { id: 'made', date: day });
    expect(findTask(finished(planner), 'made')?.date).toBe(day);
    planner = planNext(planner, MONDAY, { id: 'soon', date: null });
    expect(findTask(finished(planner), 'soon')).toMatchObject({
      date: null,
      week: NEXT,
    });
    planner = unplanNext(planner, MONDAY, 'made');
    expect(findTask(finished(planner), 'made')).toBeUndefined();
  });

  it('moves a milestone and keeps its first date', () => {
    const planner = changeReview(begin(start), MONDAY, () => ({
      milestones: { m: '2027-02-01' },
    }));
    const after = finished(planner);
    expect(after.goals[0]?.milestones).toMatchObject([
      { date: '2027-02-01', moved: ['2027-01-10'] },
    ]);
    expect(after.goals[0]?.steps).toEqual(goal.steps);
  });

  it('knows what has moved a goal in the week', () => {
    const plan = live({
      ...start,
      tasks: [task('a', { goal: { goal: 'goal', step: 's1' } })],
    });
    const idle = begin(plan.planner, plan.changes);
    expect(isIdle(goalWeek(idle, goal, draft(idle)))).toBe(true);
    plan.on('2027-01-13', (p) => toggleTask(p, 'a'));
    const planner = begin(plan.planner, plan.changes);
    expect(draft(planner).result.steps).toBe(1);
    const [now] = planner.goals;
    if (!now) throw new Error('No goal');
    expect(goalWeek(planner, now, draft(planner)).steps).toMatchObject([
      { text: 'First' },
    ]);
  });

  it('counts the times of a goal only inside the week', () => {
    const often: Goal = {
      ...goal,
      progress: {
        kind: 'frequency',
        source: 'focus',
        count: 'events',
        target: 10,
        from: '2027-01-01',
        to: null,
      },
    };
    const focus = ['2027-01-05', '2027-01-11', '2027-01-17', NEXT].map(
      (date, i) => ({ id: `f${i}`, date, minutes: 25 }),
    );
    const planner = begin({ ...empty, goals: [often], focus });
    expect(goalWeek(planner, often, draft(planner)).counted).toBe(2);
    expect(draft(planner).result.focus).toBe(50);
  });
});
