import { describe, expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { planText, readPlanner } from '../data/migrate.ts';
import { applyRows, rowsBetween } from '../data/rows.ts';
import { searchPlanner } from '../search.ts';
import type {
  Planner,
  Workout,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types.ts';
import {
  archiveExercise,
  canRemove,
  findExercise,
  saveExercise,
} from './catalogue.ts';
import { changeDraft, draftsOf, finishWorkout, startWorkout } from './gym.ts';
import { itemOf, markFilled, totalsOf } from './sets.ts';
import {
  addTemplateSet,
  archiveWorkoutTemplate,
  copyTemplateItem,
  copyWorkoutTemplate,
  instantiateWorkout,
  moveTemplateItem,
  removeWorkoutTemplate,
  repeatWorkout,
  replaceExercise,
  saveWorkoutTemplate,
  startFromTemplate,
  templateDays,
  templateItem,
  templateOfWorkout,
  withoutTargets,
} from './workoutTemplates.ts';

const DAY = '2026-12-24';
const NOW = new Date(`${DAY}T18:00:00`).getTime();
const planner: Planner = { ...examplePlanner(DAY), workouts: [] };

let count = 0;
const newId = () => `new-${++count}`;

const press = itemOf('p', 'Bench press', [8, 8, 6]);
const pyramid = {
  ...press,
  sets: press.sets.map((set, i) => ({ ...set, loadKg: 40 + 5 * i })),
};
const done: Workout = {
  id: 'own-w',
  date: '2026-12-20',
  name: 'Upper body',
  done: true,
  minutes: 50,
  source: { key: 'k', batch: 'b' },
  items: [
    pyramid,
    { ...itemOf('d', 'Dips', [10, 9]), groupId: 'g' },
    { ...itemOf('u', 'Pull-ups', [5], 80), groupId: 'g', loadUnclear: true },
  ],
};
const template: WorkoutTemplate = {
  id: 'own-t',
  ...templateOfWorkout(done, newId),
};
const withTemplate = saveWorkoutTemplate(
  { ...planner, workouts: [done] },
  template,
);
const start = (plan: Planner, id: string, day = DAY) =>
  startFromTemplate(plan, 'own-t', id, day, NOW, newId);
const find = (plan: Planner, id: string) => {
  const workout = plan.workouts.find((w) => w.id === id);
  if (!workout) throw new Error(`no ${id}`);
  return workout;
};
const idsOf = ({ items }: Pick<Workout | WorkoutTemplate, 'items'>) =>
  items.flatMap((item) => [
    item.id,
    ...(item.groupId === undefined ? [] : [item.groupId]),
    ...item.sets.map((set) => set.id),
  ]);

describe('a template of a finished workout', () => {
  it('keeps every set with its own numbers', () => {
    expect(template.name).toBe('Upper body');
    expect(template.items[0]?.sets).toMatchObject([
      { reps: 8, loadKg: 40 },
      { reps: 8, loadKg: 45 },
      { reps: 6, loadKg: 50 },
    ]);
  });

  it('keeps the supersets, and nothing that belongs to the past', () => {
    const [, dips, pullUps] = template.items;
    expect(dips?.groupId).toBeDefined();
    expect(dips?.groupId).toBe(pullUps?.groupId);
    // Nobody has said what this weight means, so it is nothing to aim at.
    expect(pullUps?.sets).toMatchObject([{ reps: 5, loadKg: null }]);
    expect(pullUps).not.toHaveProperty('loadUnclear');
    expect(pullUps?.sets[0]).not.toHaveProperty('completed');
    const old = new Set(idsOf(done));
    expect(idsOf(template).filter((id) => old.has(id))).toEqual([]);
  });

  it('leaves out what was not done', () => {
    const half = { ...done, items: [itemOf('x', 'Dips', [8, null])] };
    expect(templateOfWorkout(half, newId).items[0]?.sets).toHaveLength(1);
  });

  it('can be cleared of its targets', () => {
    for (const { sets } of withoutTargets(template.items))
      for (const set of sets)
        expect(set).toMatchObject({ reps: null, loadKg: null });
  });
});

describe('a workout by a template', () => {
  it('has empty sets with the targets beside them', () => {
    const plan = start(withTemplate, 'own-1');
    const workout = find(plan, 'own-1');
    expect(workout).toMatchObject({
      name: 'Upper body',
      done: false,
      date: DAY,
      clock: { startedAt: NOW, pausedMs: 0 },
      template: { id: 'own-t', name: 'Upper body' },
    });
    expect(workout.items[0]?.sets).toMatchObject(
      [40, 45, 50].map((loadKg, i) => ({
        reps: null,
        loadKg: null,
        completed: false,
        target: { reps: [8, 8, 6][i], loadKg },
      })),
    );
    expect(totalsOf(workout)).toMatchObject({ volumeKg: 0, otherReps: 0 });
    // The targets are not taken for what was done.
    expect(finishWorkout(plan, markFilled(workout))).toBe(plan);
    expect(plannerError(plan)).toBeNull();
  });

  it('says nothing about a set without a target', () => {
    const bare = { ...template, items: withoutTargets(template.items) };
    const { items } = instantiateWorkout(bare, 'own-1', DAY, planner, newId);
    for (const set of items.flatMap((item) => item.sets))
      expect(set).not.toHaveProperty('target');
  });

  it('shares nothing with the template or with the next one', () => {
    const [a, b] = ['own-1', 'own-2'].map((id) =>
      instantiateWorkout(template, id, DAY, planner, newId),
    );
    if (!a || !b) throw new Error('no workouts');
    const ids = [template, a, b].flatMap((one) => [...new Set(idsOf(one))]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(a.items[1]?.groupId).toBe(a.items[2]?.groupId);
    a.items[0]?.sets.pop();
    const [first] = a.items[0]?.sets ?? [];
    if (first?.target) first.target.loadKg = 1;
    expect(b.items[0]?.sets).toHaveLength(3);
    expect(b.items[0]?.sets[0]?.target?.loadKg).toBe(40);
    expect(template.items[0]?.sets[0]?.loadKg).toBe(40);
  });

  it('stays as it was when the template changes, is archived or deleted', () => {
    let plan = start(withTemplate, 'own-1');
    plan = finishWorkout(
      plan,
      markFilled({
        ...find(plan, 'own-1'),
        items: find(plan, 'own-1').items.map((item) => ({
          ...item,
          sets: item.sets.map((set) => ({ ...set, reps: 7 })),
        })),
      }),
    );
    plan = start(plan, 'own-2', '2026-12-26');
    const before = plan.workouts;
    expect(templateDays(plan)).toEqual(new Map([['own-t', '2026-12-26']]));

    const edited = saveWorkoutTemplate(plan, {
      ...template,
      name: 'Pull',
      items: moveTemplateItem(template.items.slice(1), 'none', 1),
    });
    const archived = archiveWorkoutTemplate(edited, 'own-t', true);
    const removed = removeWorkoutTemplate(archived, 'own-t');
    for (const next of [edited, archived, removed]) {
      expect(next.workouts).toBe(before);
      expect(plannerError(next)).toBeNull();
      expect(applyRows(plan, rowsBetween(plan, next))).toEqual(next);
      expect(applyRows(next, rowsBetween(next, plan))).toEqual(plan);
      expect(searchPlanner(next, 'bench', DAY)).toMatchObject([
        { kind: 'exercise', workout: { id: 'own-2' } },
      ]);
    }
    expect(find(removed, 'own-1').template?.name).toBe('Upper body');
    expect(start(removed, 'own-3')).toBe(removed);
  });

  it('does not start beside an unfinished one', () => {
    const plan = startWorkout(withTemplate, 'own-0', DAY);
    expect(start(plan, 'own-1')).toBe(plan);
    expect(repeatWorkout(plan, 'own-w', 'own-1', DAY, NOW, newId)).toBe(plan);
  });

  it('has the names of today', () => {
    const chins = findExercise(withTemplate, 'pull-ups');
    if (!chins) throw new Error('no pull-ups');
    const plan = saveExercise(withTemplate, { ...chins, name: 'Chins' });
    expect(find(start(plan, 'own-1'), 'own-1').items[2]?.exercise).toBe(
      'Chins',
    );
  });
});

describe('a repeated workout', () => {
  const plan = repeatWorkout(withTemplate, 'own-w', 'own-1', DAY, NOW, newId);
  const again = find(plan, 'own-1');

  it('has the exercises, the number of sets and the supersets', () => {
    expect(again.name).toBe('Upper body');
    expect(
      again.items.map(({ exerciseId, sets }) => [exerciseId, sets.length]),
    ).toEqual([
      ['bench-press', 3],
      ['dips', 2],
      ['pull-ups', 1],
    ]);
    expect(again.items[1]?.groupId).toBe(again.items[2]?.groupId);
    expect(again.items[1]?.groupId).not.toBe('g');
  });

  it('has nothing else of the old one', () => {
    for (const key of ['minutes', 'source', 'template', 'rest'])
      expect(again).not.toHaveProperty(key);
    expect(again.clock).toEqual({ startedAt: NOW, pausedMs: 0 });
    expect(again.items[2]).not.toHaveProperty('loadUnclear');
    for (const { id, ...set } of again.items.flatMap((item) => item.sets)) {
      expect(id).toMatch(/^new-/);
      expect(set).toEqual({ reps: null, loadKg: null, completed: false });
    }
    expect(find(plan, 'own-w')).toBe(done);
  });
});

describe('the exercises of a template', () => {
  const item = (id: string, groupId?: string): WorkoutTemplateItem => ({
    ...templateItem({ id, name: id }, id, newId),
    ...(groupId && { groupId }),
  });
  const items = [item('a'), item('b', 'g'), item('c', 'g'), item('d')];
  const order = (list: WorkoutTemplateItem[]) =>
    list.map(({ id }) => id).join('');

  it('move one place, a superset as a whole', () => {
    expect(order(moveTemplateItem(items, 'a', 1))).toBe('bcad');
    expect(order(moveTemplateItem(items, 'd', -1))).toBe('adbc');
    expect(order(moveTemplateItem(items, 'b', 1))).toBe('acbd');
    expect(order(moveTemplateItem(items, 'b', -1))).toBe('bcad');
    expect(order(moveTemplateItem(items, 'c', 1))).toBe('adbc');
    expect(moveTemplateItem(items, 'a', -1)).toBe(items);
    expect(moveTemplateItem(items, 'd', 1)).toBe(items);
  });

  it('are copied after the superset and without it', () => {
    const next = copyTemplateItem(items, 'b', 'x', newId);
    expect(order(next)).toBe('abcxd');
    expect(next[3]?.groupId).toBeUndefined();
    expect(next[3]?.sets[0]?.id).not.toBe(items[1]?.sets[0]?.id);
  });

  it('get a set like the last one', () => {
    const [bench] = template.items;
    if (!bench) throw new Error('no exercise');
    expect(addTemplateSet(bench, 'more').sets.at(-1)).toEqual({
      id: 'more',
      reps: 6,
      loadKg: 50,
    });
  });

  it('keep the reps but not the weight of another exercise', () => {
    const [bench] = template.items;
    if (!bench) throw new Error('no exercise');
    const other = replaceExercise(bench, { id: 'dips', name: 'Dips' });
    expect(other).toMatchObject({ exerciseId: 'dips', exercise: 'Dips' });
    expect(other.sets.map(({ reps }) => reps)).toEqual([8, 8, 6]);
    expect(other.sets.every(({ loadKg }) => loadKg === null)).toBe(true);
  });
});

describe('the library', () => {
  it('takes no template without a name or an exercise', () => {
    for (const part of [{ name: ' ' }, { items: [] }])
      expect(saveWorkoutTemplate(planner, { ...template, ...part })).toBe(
        planner,
      );
  });

  it('puts a new exercise into the catalogue and keeps it there', () => {
    const row = templateItem({ id: 'own-x', name: 'Row' }, 'i', newId);
    const plan = saveWorkoutTemplate(planner, {
      id: 'own-t',
      name: 'Back',
      items: [row],
    });
    expect(findExercise(plan, 'own-x')?.name).toBe('Row');
    expect(canRemove(plan, 'own-x')).toBe(false);
    expect(canRemove(removeWorkoutTemplate(plan, 'own-t'), 'own-x')).toBe(true);
  });

  it('keeps an archived exercise in the template', () => {
    const plan = archiveExercise(withTemplate, 'dips', true);
    expect(find(start(plan, 'own-1'), 'own-1').items).toHaveLength(3);
  });

  it('copies a template with ids of its own', () => {
    const plan = copyWorkoutTemplate(
      archiveWorkoutTemplate(withTemplate, 'own-t', true),
      'own-t',
      newId,
    );
    const copy = plan.workoutTemplates[1];
    if (!copy) throw new Error('no copy');
    expect(copy).toMatchObject({ name: 'Upper body (copy)' });
    expect(copy.archived).toBeUndefined();
    const old = new Set(idsOf(template));
    expect(idsOf(copy).filter((id) => old.has(id))).toEqual([]);
  });

  it('survives storage, two tabs and a clean start', () => {
    const read = readPlanner(JSON.parse(planText(withTemplate)));
    expect(read).toEqual(JSON.parse(JSON.stringify(withTemplate)));
    const mine = saveWorkoutTemplate(withTemplate, {
      ...template,
      name: 'Mine',
    });
    const theirs = saveWorkoutTemplate(withTemplate, {
      ...template,
      id: 'own-2',
      name: 'Theirs',
    });
    const both = applyRows(theirs, rowsBetween(withTemplate, mine));
    expect(both.workoutTemplates.map(({ name }) => name)).toEqual([
      'Mine',
      'Theirs',
    ]);
    expect(cleanStart(withTemplate, DAY).workoutTemplates).toBe(
      withTemplate.workoutTemplates,
    );
  });

  it('leaves the templates of days and weeks alone', () => {
    expect(withTemplate.templates).toBe(planner.templates);
    expect(draftsOf(withTemplate)).toEqual([]);
    expect(changeDraft(withTemplate, 'own-w', (w) => w).workouts).toEqual([
      done,
    ]);
  });
});
