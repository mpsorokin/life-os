// @vitest-environment jsdom
// The whole way through the page and the dialogs of a habit
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
  finishWorkout,
  type Habit,
  type HabitRule,
} from '@/entities/planner/index.ts';
import { HabitEditor } from '@/features/edit-habit/index.ts';
import { dayAndMonth } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import HabitsPage from './HabitsPage.tsx';

const [MONDAY, TODAY] = ['2026-12-21', '2026-12-26'] as const;
const rule = (parts: Partial<HabitRule> = {}): HabitRule => ({
  ...{ from: '2026-11-02', days: [], perWeek: 3, target: 1, unit: null },
  source: 'gym',
  ...parts,
});
const gym: Habit = { id: 'g', name: 'Gym', color: '#000', rules: [rule()] };

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 26, 12) });
});

const use = (...habits: Habit[]) =>
  changePlanner(() => ({
    ...examplePlanner(TODAY),
    ...{ example: false, workouts: [], marks: {}, workoutGoal: 4, habits },
  }));
beforeEach(async () => {
  // The storage was emptied behind the back of the plan: the first change finds it out.
  use(gym);
  await new Promise((resolve) => setTimeout(resolve));
  use(gym);
});

function open(search = '') {
  const router = createMemoryRouter(
    [
      {
        path: '/lifestyle/habits',
        element: (
          <>
            <HabitsPage />
            <HabitEditor />
          </>
        ),
      },
      { path: '*', element: <p>Another page</p> },
    ],
    { initialEntries: [`/lifestyle/habits${search}`] },
  );
  render(
    <>
      <RouterProvider router={router} />
      <Toast />
    </>,
  );
  return router;
}
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
// The dialogs are loaded when they are asked for.
const inDialog = async () => within(await screen.findByRole('dialog'));
const cell = (day: string) =>
  screen.getByRole('button', {
    name: new RegExp(`^Gym, ${dayAndMonth(day)}:`),
  });
const habit = () => {
  const [first] = currentPlanner().habits;
  if (!first) throw new Error('no habit');
  return first;
};

it('shows the workout behind a day and plans a day ahead', async () => {
  changePlanner((plan) =>
    finishWorkout(plan, {
      ...{
        id: 'w',
        date: '2026-12-22',
        name: 'Upper',
        done: false,
        items: examplePlanner(TODAY).workouts[0]?.items ?? [],
      },
    }),
  );
  open();
  expect(currentPlanner().marks).toEqual({});
  fireEvent.click(cell('2026-12-22'));
  expect((await inDialog()).getByText('From Gym')).toBeTruthy();
  expect(
    (await inDialog())
      .getByRole('link', { name: 'Upper' })
      .getAttribute('href'),
  ).toContain('w');
  press('Close');
  fireEvent.click(cell('2026-12-27'));
  expect((await inDialog()).queryByRole('checkbox')).toBeNull();
  press('Plan for this day');
  expect(currentPlanner().habitDays).toEqual({ '2026-12-27': { g: true } });
  press('Remove from day');
  press('Close');
  expect(currentPlanner().habitDays).toEqual({});
});

it('changes the goal of the week from the next Monday', async () => {
  open();
  press('Edit: Gym');
  await inDialog();
  press('5');
  press('Use Gym goal');
  press('Save');
  expect(habit().rules).toEqual([
    rule(),
    rule({ from: '2026-12-28', perWeek: 4 }),
  ]);
  expect(currentPlanner().workoutGoal).toBe(4);
});

it('pauses with a goal for the short week, and goes on earlier', async () => {
  open();
  press('Pause: Gym');
  await inDialog();
  fireEvent.change(screen.getByLabelText('First day'), {
    target: { value: MONDAY },
  });
  fireEvent.change(screen.getByLabelText('Last day'), {
    target: { value: '2026-12-26' },
  });
  press('Aim for 1');
  press('Pause');
  expect(habit()).toMatchObject({
    breaks: [{ kind: 'pause', from: MONDAY, to: '2026-12-26' }],
    weekGoals: { [MONDAY]: 1 },
  });
  press('Resume: Gym');
  expect(habit().breaks).toEqual([
    { kind: 'pause', from: MONDAY, to: '2026-12-25' },
  ]);
});

it('opens the card of an archived habit by its address', () => {
  use(gym, {
    ...{ ...gym, id: 'old', name: 'Piano' },
    breaks: [{ kind: 'archive', from: '2026-12-01', to: null }],
  });
  const router = open('?habit=old');
  expect(screen.queryByRole('region', { name: 'Gym' })).toBeNull();
  expect(screen.getByRole('region', { name: 'Piano' })).toBeTruthy();
  press('Year');
  expect(router.state.location.pathname).toBe('/planner/year');
  expect(router.state.location.search).toBe(`?day=${TODAY}&habit=old`);
});

it('opens a week of the period', async () => {
  const router = open();
  press(/days done up to/);
  fireEvent.click(
    (await inDialog()).getByRole('button', { name: /^7–13 December/ }),
  );
  expect(router.state.location.search).toBe('?day=2026-12-07');
});

it('asks about the workouts instead of linking by the name', async () => {
  use({
    ...gym,
    suggest: 'gym',
    rules: [rule({ source: 'manual', perWeek: undefined, days: [2, 4, 6] })],
  });
  open();
  press('Set up');
  await inDialog();
  press('Connect to Gym');
  expect(habit().suggest).toBeUndefined();
  expect(habit().rules.at(-1)?.source).toBe('gym');
});

it('counts the glasses of today and corrects an earlier day apart', async () => {
  const YESTERDAY = '2026-12-25';
  use({
    ...{ id: 'w', name: 'Water', color: '#000' },
    rules: [
      rule({
        ...{
          source: 'manual',
          perWeek: undefined,
          days: [1, 2, 3, 4, 5, 6, 7],
        },
        ...{ target: 8, unit: 'glasses' },
      }),
    ],
  });
  changePlanner((plan) => ({
    ...plan,
    marks: { [YESTERDAY]: { w: 5 }, [TODAY]: { w: 3 } },
  }));
  const glasses = (day: string) => currentPlanner().marks[day]?.w;
  const water = (day: string) =>
    screen.getByRole('button', {
      name: new RegExp(`^Water, ${dayAndMonth(day)}:`),
    });
  open();
  expect(screen.getByText('Today · 3/8 glasses')).toBeTruthy();
  press('Water: more');
  press('Water: less');
  expect(glasses(TODAY)).toBe(3);
  for (let left = 5; left > 0; left--) press('Water: more');
  expect(water(TODAY).textContent).toBe('8');

  // A press on a full day opens it and takes nothing away.
  fireEvent.click(water(TODAY));
  expect((await inDialog()).getByText('8 of 8 glasses')).toBeTruthy();
  press('Close');
  expect(glasses(TODAY)).toBe(8);

  fireEvent.click(water(YESTERDAY));
  fireEvent.click(
    (await inDialog()).getByRole('button', { name: 'Water: less' }),
  );
  press('Close');
  expect([glasses(YESTERDAY), glasses(TODAY)]).toEqual([4, 8]);

  press('Previous week');
  expect(screen.queryByText(/^Today ·/)).toBeNull();
});

it('marks a plain habit with one press', () => {
  use({
    ...{ id: 'r', name: 'Read', color: '#000' },
    rules: [
      rule({
        ...{
          source: 'manual',
          perWeek: undefined,
          days: [1, 2, 3, 4, 5, 6, 7],
        },
      }),
    ],
  });
  open();
  press(/^Read, 26 December/);
  expect(currentPlanner().marks[TODAY]).toEqual({ r: 1 });
  press(/^Read, 26 December/);
  expect(currentPlanner().marks[TODAY]?.r ?? 0).toBe(0);
  expect(screen.queryByText(/^Today ·/)).toBeNull();
});
