import { describe, expect, it } from 'vitest';
import { addDays } from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner, ownInExample } from './example.ts';
import { planText, readPlanner } from './migrate.ts';
import { setWeight } from '../growth/bodyWeight.ts';
import { assignHabit, habitStart, setMark } from '../growth/habits.ts';
import { toggleTask } from '../planner.ts';
import type { Planner } from '../types.ts';

const MADE = '2026-12-24';
const NOW = '2026-12-28';
const [water, read] = [{ id: 'water' }, { id: 'read' }];

const stored = (planner: Planner) => {
  const next = readPlanner(JSON.parse(planText(planner)));
  if (!next) throw new Error('the plan was not read');
  return next;
};
const example = examplePlanner(MADE);

// Plans that are stored with the example in them are told apart by this. If it fails,
// the way the example is made has changed, and made-up data would be taken for own.
it('the example is made as it always was', () => {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const kg = Object.values(example.weights);
  const marks = Object.values(example.marks).flatMap((day) =>
    Object.values(day),
  );
  expect({
    weights: [kg.length, sum(kg).toFixed(1)],
    marks: [marks.length, sum(marks)],
    workouts: example.workouts.map(({ id }) => id).join(' '),
  }).toMatchInlineSnapshot(`
    {
      "marks": [
        256,
        735,
      ],
      "weights": [
        32,
        "2630.1",
      ],
      "workouts": "d35 d33 d30 d28 d26 d23 d21 d19 d16 d14 d12 d9 d7 d5 d2",
    }
  `);
});

describe('a clean start', () => {
  it('finds nothing of the user in the example, also in a stored one', () => {
    for (const planner of [example, stored(example)])
      expect(ownInExample(planner)).toEqual({
        ...{ weights: {}, marks: {}, steps: [], entries: 0, changed: [] },
      });
  });

  it('keeps new and corrected measurements and marks', () => {
    const [known = ''] = Object.keys(example.weights);
    let planner = setWeight(stored(example), NOW, 76.4);
    planner = setWeight(planner, known, 90);
    planner = setMark(planner, water, MADE, 7); // was 3
    planner = setMark(planner, read, NOW, 1);
    planner = assignHabit(planner, 'read', NOW, true);
    const clean = cleanStart(stored(planner), NOW);
    expect(clean.weights).toEqual({ [known]: 90, [NOW]: 76.4 });
    expect(clean.marks).toEqual({ [MADE]: { water: 7 }, [NOW]: { read: 1 } });
    expect(clean.habitDays).toEqual({ [NOW]: { read: true } });
    const starts = clean.habits.map((habit) => [habit.id, habitStart(habit)]);
    expect(Object.fromEntries(starts)).toMatchObject({
      ...{ water: MADE, read: NOW, sleep: NOW },
    });
    // Another start changes nothing more.
    expect(cleanStart(clean, NOW).weights).toEqual(clean.weights);
  });

  it('is not misled by moved entries', () => {
    const planner = {
      ...example,
      workouts: example.workouts.map((workout, i) =>
        i < 3 ? { ...workout, date: addDays(workout.date, 2) } : workout,
      ),
    };
    expect(cleanStart(planner, NOW).weights).toEqual({});
    expect(ownInExample(planner).changed).toHaveLength(3);
  });

  it('takes the old marks next to made-up workouts for made-up ones', () => {
    const old = example.workouts.reduce(
      (planner, { date }) => setMark(planner, { id: 'gym' }, date, 1),
      example,
    );
    expect(ownInExample(old).marks).toEqual({});
  });

  it('keeps own habits, pauses and ticked steps as they are', () => {
    const own = { ...example.habits[0], id: 'own-habit', name: 'Mine' };
    const pause = { kind: 'pause' as const, from: NOW, to: null };
    const planner = {
      ...example,
      habits: [
        ...example.habits.map((habit) =>
          habit.id === 'sleep' ? { ...habit, breaks: [pause] } : habit,
        ),
        own as Planner['habits'][number],
      ],
      trees: example.trees.map((tree) => ({
        ...tree,
        skills: tree.skills.map((skill) => ({
          ...skill,
          steps: skill.steps.map((step) =>
            step.id === 'arrays-1' ? { ...step, done: true } : step,
          ),
        })),
      })),
    };
    const clean = cleanStart(planner, NOW);
    expect(clean.habits.find(({ id }) => id === 'own-habit')).toEqual(own);
    expect(clean.habits.find(({ id }) => id === 'sleep')?.breaks).toEqual([
      pause,
    ]);
    const done = clean.trees.flatMap(({ skills }) =>
      skills.flatMap(({ steps }) => steps.filter((step) => step.done)),
    );
    expect(done.map(({ id }) => id)).toEqual(['arrays-1']);
  });

  it('names the made-up entries that were changed, and removes them', () => {
    const planner = toggleTask(example, 'e');
    expect(ownInExample(planner).changed).toEqual(['Pick up a parcel']);
    expect(cleanStart(planner, NOW).tasks).toEqual([]);
  });

  it('removes the reviews, which have counted the made-up tasks', () => {
    const review = { id: '2026-12-21' } as Planner['reviews'][number];
    expect(cleanStart({ ...example, reviews: [review] }, NOW).reviews).toEqual(
      [],
    );
  });
});
