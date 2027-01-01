import {
  button,
  expect,
  noSideScroll,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

const at = (day: string, time = '18:00') =>
  new Date(`2026-12-${day}T${time}:00+03:00`);

interface Stored {
  tasks: {
    id: string;
    title: string;
    date: string | null;
    done: boolean;
    training?: { template?: string };
  }[];
  workouts: { id: string; date: string; done: boolean; taskId?: string }[];
}
const stored = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

const UPPER = {
  id: 'own-upper',
  name: 'Upper body',
  items: [
    {
      id: 'i',
      exerciseId: 'dips',
      exercise: 'Dips',
      sets: [{ id: 's', reps: 8, loadKg: null }],
    },
  ],
};
const task = (id: string, title: string, day: string, extra: object = {}) => ({
  id: `own-${id}`,
  title,
  date: `2026-12-${day}`,
  time: null,
  dir: 'gym',
  done: false,
  ...extra,
});
const BY_UPPER = { training: { template: 'own-upper' } };

async function seed(page: Page, day: string, parts: object, path = '/gym') {
  await page.clock.setFixedTime(at(day));
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  const plan = {
    ...(await stored(page)),
    ...{ workouts: [], tasks: [], repeats: [], workoutTemplates: [UPPER] },
    ...parts,
  };
  await putPlan(page, JSON.stringify(plan));
  await page.goto(path);
}

const next = (page: Page) => region(page, 'Up next');
const card = (page: Page) => region(page, 'Gym this week');
const dialog = (page: Page) => page.getByRole('dialog');

// The page moves the focus to a workout that has just begun, so it goes first.
async function addExercise(page: Page, name: string) {
  await expect(region(page, 'New workout')).toBeFocused();
  await page.getByLabel('New exercise').fill(name);
  await page.keyboard.press('Enter');
}

async function doOneSet(page: Page, name = 'Dips', reps = '8') {
  await page.getByLabel(`${name}, set 1, reps`).fill(reps);
  await page
    .getByRole('checkbox', { name: `${name}, set 1, done`, exact: true })
    .click();
  await button(page, 'Finish the workout').click();
}

test('planned on Sunday, moved on Tuesday, done on Wednesday', async ({
  page,
}) => {
  const pass = task('pass', 'Buy a pass', '23');
  await seed(page, '20', { tasks: [pass] });
  await expect(next(page)).toContainText(
    'No workout planned for the next four weeks',
  );
  await page.locator('.gym-more summary').click();
  await button(page, 'Plan a workout').click();
  const kind = dialog(page).getByRole('combobox', {
    name: 'Workout',
    exact: true,
  });
  await expect(kind).toHaveValue('free');
  await kind.selectOption({ label: 'Template: Upper body' });
  await expect(dialog(page).getByLabel('What to do')).toHaveValue('Upper body');
  await dialog(page).getByLabel('Day', { exact: true }).fill('2026-12-22');
  await dialog(page).getByLabel('Time', { exact: true }).fill('19:00');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  await expect(next(page)).toContainText('Tue, 22 December, 19:00–20:00');
  await expect(next(page)).toContainText('Template “Upper body”');
  await expect(button(page, 'Start planned workout')).toHaveCount(0);

  await page.clock.setFixedTime(at('22'));
  await page.goto('/gym');
  await expect(button(page, 'Start planned workout')).toBeVisible();
  await next(page)
    .getByRole('button', { name: /^Upper body/ })
    .click();
  await dialog(page).getByLabel('Day', { exact: true }).fill('2026-12-23');
  await button(page, 'Save').click();
  await expect(next(page)).toContainText('Tomorrow, 19:00–20:00');
  await expect(button(page, 'Start planned workout')).toHaveCount(0);

  // Another day shows its plan and starts nothing.
  await page.goto('/?day=2026-12-23');
  await card(page).getByRole('button', { name: 'Open the plan' }).click();
  await expect(dialog(page).getByLabel('What to do')).toHaveValue('Upper body');
  await button(page, 'Close').click();

  await page.clock.setFixedTime(at('23'));
  await page.goto('/');
  await expect(card(page)).toContainText('Upper body Today, 19:00–20:00');
  await expect(card(page)).toContainText('0 of 3 training days');
  await card(page)
    .getByRole('button', { name: 'Start planned workout' })
    .click();
  await expect(region(page, 'New workout')).toBeFocused();
  const address = page.url();
  await expect(button(page, /^Planned as “Upper body”/)).toBeVisible();
  await page.goto('/');
  await expect(button(page, 'Start planned workout')).toHaveCount(0);
  await card(page).getByRole('link', { name: 'Continue the workout' }).click();
  await expect(page).toHaveURL(address);
  // The page moves the focus to the workout, and what is typed before that is lost.
  await expect(region(page, 'New workout')).toBeFocused();

  await doOneSet(page);
  await expect(page.getByLabel('Task to close')).toHaveValue(/.+/);
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Finish').evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await expect(region(page, 'Workout')).toContainText('Wed, 23 December');
  await expect.poll(async () => (await stored(page)).workouts).toHaveLength(1);
  const plan = await stored(page);
  expect(plan.workouts[0]).toMatchObject({ date: '2026-12-23', done: true });
  expect(plan.tasks.map(({ title, done }) => [title, done])).toEqual([
    ['Buy a pass', false],
    ['Upper body', true],
  ]);
  await page.goto('/');
  await expect(card(page)).toContainText('1 of 3 training days');
  await expect(
    page.getByRole('checkbox', { name: 'Upper body' }),
  ).toBeChecked();
});

test('a missed workout is moved or skipped and leaves no result', async ({
  page,
}) => {
  await seed(page, '24', {
    tasks: [
      task('a', 'Legs', '22', { training: {} }),
      task('b', 'Back', '23', { training: {} }),
    ],
  });
  const missed = region(page, 'Missed');
  await expect(missed.getByRole('listitem')).toHaveCount(2);
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Skip: Legs, Tue, 22 December').click();
  await expect(missed.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText('“Legs” skipped');
  await button(page, 'Undo').click();
  await expect(missed.getByRole('listitem')).toHaveCount(2);
  await button(page, 'Move: Back, Wed, 23 December').click();
  await dialog(page)
    .getByRole('textbox', { name: 'Another day' })
    .fill('2026-12-26');
  await dialog(page)
    .getByRole('button', { name: /no hour/ })
    .click();
  await expect(next(page)).toContainText('BackSat, 26 December');
  await expect(missed.getByRole('listitem')).toHaveCount(1);
  expect((await stored(page)).workouts).toEqual([]);
});

test('a template deleted before the start is replaced', async ({ page }) => {
  await seed(page, '24', {
    tasks: [task('a', 'Legs', '24', { training: { template: 'own-gone' } })],
  });
  await expect(next(page)).toContainText('Its template was deleted');
  await button(page, 'Start planned workout').click();
  const choice = dialog(page).getByLabel('Start with');
  await expect(choice).toBeFocused();
  await choice.selectOption({ label: 'Upper body' });
  await button(page, 'Start').click();
  await expect(region(page, 'New workout')).toContainText(
    'From the template “Upper body”',
  );
  await expect
    .poll(async () => (await stored(page)).workouts[0]?.taskId)
    .toBe('own-a');
});

test('six pull-ups leave the step and its task open', async ({ page }) => {
  const step = { skill: 'pullups', step: 'pullups-1' };
  await seed(page, '24', {
    tasks: [task('a', 'Ten pull-ups', '24', { training: {}, step })],
  });
  await button(page, 'Start planned workout').click();
  await addExercise(page, 'Pull-ups');
  await doOneSet(page, 'Pull-ups', '6');
  await expect(page.getByText('only if the result of its step')).toBeVisible();
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).toBeVisible();
  await expect
    .poll(async () => (await stored(page)).workouts[0]?.done)
    .toBe(true);
  expect((await stored(page)).tasks[0]?.done).toBe(false);
  await expect(button(page, 'Start planned workout')).toHaveCount(0);
});

test('an older task is closed by choice and opens with the deletion', async ({
  page,
}) => {
  await seed(page, '24', {
    tasks: [task('a', 'Gym', '24'), task('b', 'Buy a pass', '24')],
  });
  await button(page, 'Start without a plan').click();
  await addExercise(page, 'Dips');
  await doOneSet(page);
  const choice = page.getByLabel('Task to close');
  await expect(choice).toHaveValue('');
  await choice.selectOption({ label: 'Gym' });
  await button(page, 'Finish').click();
  const states = async () => (await stored(page)).tasks.map(({ done }) => done);
  await expect.poll(states).toEqual([true, false]);

  await button(page, 'Delete').click();
  await expect(dialog(page)).toContainText('It has closed the task “Gym”');
  expect(
    await dialog(page).evaluate((box) => box.scrollWidth <= box.clientWidth),
  ).toBe(true);
  await button(page, 'Cancel').click();
  await expect(region(page, 'Workout')).toBeVisible();
  await button(page, 'Delete').click();
  await button(page, 'Delete the workout').click();
  await expect.poll(states).toEqual([false, false]);
  await button(page, 'Undo').click();
  await expect.poll(states).toEqual([true, false]);
  expect((await stored(page)).workouts).toHaveLength(1);
});

test('a task deleted during the workout leaves the workout', async ({
  page,
}) => {
  await seed(page, '24', { tasks: [task('a', 'Upper', '24', BY_UPPER)] });
  await button(page, 'Start planned workout').click();
  await button(page, /^Planned as “Upper”/).click();
  await dialog(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('has been deleted.')).toBeVisible();
  await doOneSet(page);
  await expect(page.getByLabel('Task to close')).toHaveCount(0);
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).toContainText('Thu, 24 December');
  await button(page, 'Unlink').click();
  await expect(page.getByText('has been deleted.')).toHaveCount(0);
  await expect
    .poll(async () => (await stored(page)).workouts)
    .toEqual([expect.not.objectContaining({ taskId: expect.anything() })]);
});
