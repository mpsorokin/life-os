import { readFile } from 'node:fs/promises';
import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  openSettings,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const set = (id: string, reps: number, loadKg: number | null = null) => ({
  id,
  reps,
  loadKg,
  completed: true,
});
const UPPER = {
  id: 'own-w',
  date: '2026-12-20',
  name: 'Upper body',
  done: true,
  items: [
    {
      id: 'p',
      exerciseId: 'bench-press',
      exercise: 'Bench press',
      sets: [set('p0', 8, 40), set('p1', 8, 45), set('p2', 6, 50)],
    },
    {
      id: 'd',
      exerciseId: 'dips',
      exercise: 'Dips',
      sets: [set('d0', 10), set('d1', 9)],
    },
  ],
};
const set0 = { id: 's', reps: 8, loadKg: null };
const program = (id: string, name: string, ...exercises: string[]) => ({
  id: `own-${id}`,
  name,
  items: exercises.map((exercise) => ({
    id: `${id}-${exercise}`,
    exerciseId: exercise.toLowerCase().replace(' ', '-'),
    exercise,
    sets: [set0],
  })),
});

interface Set {
  id: string;
  reps: number | null;
  loadKg: number | null;
  target?: { reps: number | null; loadKg: number | null };
}
interface Stored {
  templates: unknown[];
  workouts: { id: string; name: string; items: { sets: Set[] }[] }[];
  workoutTemplates: {
    name: string;
    archived?: boolean;
    items: { exercise: string; sets: Set[] }[];
  }[];
}
const stored = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

async function seed(page: Page, parts: object, path: string) {
  await page.goto('/gym');
  await button(page, 'Start now').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  await putPlan(
    page,
    JSON.stringify({ ...(await stored(page)), workouts: [UPPER], ...parts }),
  );
  await page.goto(path);
}
const dialog = (page: Page) => page.getByRole('dialog');
const names = (page: Page) => dialog(page).locator('.program-top b');
// Ready programs use the same cards, with Add instead of Edit or Delete.
const programs = (page: Page) =>
  page.locator('.program').filter({
    has: page.getByRole('button', { name: /^(Edit|Delete|Bring back): / }),
  });

test('a finished workout becomes a template and is done by it again', async ({
  page,
  browserName,
}) => {
  await seed(page, {}, '/gym?workout=own-w');
  await button(page, 'Save as template').click();
  await expect(dialog(page).getByLabel('Name')).toHaveValue('Upper body');
  await dialog(page)
    .getByLabel('Category')
    .selectOption({ label: 'Upper body' });
  const load = (n: number) =>
    dialog(page).getByLabel(`Bench press, set ${n}, target weight, kg`);
  for (const [i, kg] of ['40', '45', '50'].entries())
    await expect(load(i + 1)).toHaveValue(kg);
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  await expect(page.getByRole('status')).toContainText('“Upper body” saved');
  // A tap in Safari focuses no button, so there the focus has nowhere to return.
  if (browserName !== 'webkit')
    await expect(button(page, 'Save as template')).toBeFocused();

  await page.getByRole('link', { name: 'From template' }).click();
  await expect(heading(page, 'Templates')).toBeVisible();
  const card = programs(page);
  await expect(card).toContainText('Upper body. 2 exercises, 5 sets');
  await expect(card).toContainText('8 × 40 kg / 8 × 45 kg / 6 × 50 kg');
  await button(page, 'Start: Upper body').click();

  // The targets are hints: the fields are empty and nothing counts yet.
  const workout = region(page, 'New workout');
  await expect(workout).toBeFocused();
  await expect(region(page, 'Workout clock')).toBeVisible();
  const reps = page.getByLabel('Bench press, set 2, reps');
  const weight = page.getByLabel('Bench press, set 2, weight, kg');
  await expect(reps).toHaveValue('');
  await expect(weight).toHaveValue('');
  await expect(weight).toHaveAttribute('placeholder', '45');
  await expect(workout).toContainText('Target 8 × 45 kg');
  await expect(workout).not.toContainText('Volume');
  expect(await noSideScroll(page)).toBe(true);
  await reps.fill('7');
  await weight.fill('45');
  await page
    .getByRole('checkbox', { name: 'Bench press, set 2, done' })
    .click();
  await expect(workout).toContainText('Volume 315 kg in 1 set.');

  // No second one beside it
  await page.goto('/gym/templates');
  await expect(button(page, 'Start: Upper body')).toHaveCount(0);
  await region(page, 'Unfinished workout')
    .getByRole('link', { name: 'Resume' })
    .click();
  await button(page, 'Finish the workout').click();
  await button(page, 'Finish').click();
  await expect(region(page, 'Workout')).toContainText(
    'From the template “Upper body”',
  );

  // The template changes and goes to the archive, the workouts stay.
  const before = (await stored(page)).workouts;
  await page.goto('/gym/templates');
  await expect(region(page, 'Last used')).toContainText(
    'Last on 24 December 2026',
  );
  await button(page, 'Edit: Upper body').click();
  await dialog(page).getByLabel('Name').fill('Press day');
  await load(1).fill('60');
  await button(page, 'Remove: Dips').click();
  await button(page, 'Save').click();
  await expect(card).toContainText('Press day');
  await button(page, 'Archive: Press day').click();
  await expect(page.getByText('No templates yet')).toBeVisible();
  await button(page, 'Undo').click();
  await expect(card).toContainText('Press day');
  await button(page, 'Archive: Press day').click();
  await expect
    .poll(async () => (await stored(page)).workoutTemplates[0]?.archived)
    .toBe(true);
  expect((await stored(page)).workouts).toEqual(before);

  await page.getByText('Archive, 1 template').click();
  await button(page, 'Delete: Press day').click();
  await expect(card).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(page.getByText('Archive, 1 template')).toBeVisible();
});

test('a workout is repeated without a template', async ({ page }) => {
  await seed(page, {}, '/gym?workout=own-w');
  await button(page, 'Repeat this workout').click();
  await expect(region(page, 'New workout')).toBeFocused();
  await expect(region(page, 'Workout clock')).toBeVisible();
  await expect(page.getByLabel('Name of the workout')).toHaveValue(
    'Upper body',
  );
  await expect(page.getByLabel(/^Dips, set \d, reps$/)).toHaveCount(2);
  await expect(page.getByLabel('Dips, set 1, reps')).toHaveValue('');
  await expect(region(page, 'New workout')).toContainText('Last time 10');
  await expect(region(page, 'New workout')).not.toContainText('Target');
  await expect.poll(async () => (await stored(page)).workouts.length).toBe(2);
  expect((await stored(page)).workoutTemplates).toEqual([]);

  // Another one is not offered while this one goes on.
  await page.goto('/gym?workout=own-w');
  await expect(button(page, 'Save as template')).toBeVisible();
  await expect(button(page, 'Repeat this workout')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Resume/ })).toBeVisible();
});

test('a template is made by hand and put in order from the keyboard', async ({
  page,
}) => {
  await seed(page, {}, '/gym/templates');
  await button(page, 'New template').click();
  await expect(button(page, 'Add')).toBeDisabled();
  await dialog(page).getByLabel('Name').fill('Pull');
  const field = page.getByRole('combobox', { name: 'New exercise' });
  for (const name of ['dips', 'pull-ups', 'Wrist curls']) {
    await field.fill(name);
    await page.keyboard.press('Enter');
  }
  const first = dialog(page).getByLabel('Wrist curls, set 1, target reps');
  await expect(first).toBeFocused();
  await expect(names(page)).toHaveText(['Dips', 'Pull-ups', 'Wrist curls']);
  // The same one again leads to its row.
  await field.fill('wrist CURLS');
  await page.keyboard.press('Enter');
  await expect(first).toBeFocused();
  await expect(names(page)).toHaveCount(3);

  // The focus goes along, and at the edge it takes the other button.
  await button(page, 'Move up: Wrist curls').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Move up: Wrist curls')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(names(page)).toHaveText(['Wrist curls', 'Dips', 'Pull-ups']);
  await expect(button(page, 'Move down: Wrist curls')).toBeFocused();
  await expect(dialog(page).locator('[aria-live]')).toHaveText(
    'Wrist curls: 1 of 3',
  );

  // A superset moves as a whole.
  await button(page, 'Dips: superset').click();
  await button(page, 'With Pull-ups').click();
  await button(page, 'Move up: Dips').click();
  await expect(names(page)).toHaveText(['Dips', 'Pull-ups', 'Wrist curls']);

  // What cannot be read is not stored in silence.
  await first.fill('ten');
  await button(page, 'Add').click();
  await expect(first).toBeFocused();
  await expect(dialog(page)).toBeVisible();
  await first.fill('12');
  await button(page, 'Wrist curls: add a set').click();
  await button(page, 'Remove: Wrist curls, set 2').click();
  await button(page, 'Remove: Wrist curls, set 2').click();
  await button(page, 'Duplicate: Wrist curls').click();
  await expect(names(page)).toHaveCount(4);
  await button(page, 'Remove: Wrist curls').last().click();
  await button(page, 'Add').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect
    .poll(async () => (await stored(page)).workoutTemplates)
    .toMatchObject([
      {
        name: 'Pull',
        items: [
          { exercise: 'Dips' },
          { exercise: 'Pull-ups' },
          { exercise: 'Wrist curls', sets: [{ reps: 12 }, { reps: null }] },
        ],
      },
    ]);
  await page.goto('/gym/exercises?name=wrist');
  await expect(page.getByRole('link', { name: /^Wrist curls/ })).toBeVisible();
});

test('an archived exercise is shown and can be replaced', async ({ page }) => {
  const archived = {
    ...{ id: 'dips', name: 'Dips', aliases: [], muscle: 'triceps' },
    ...{ measure: 'reps', archived: true },
  };
  await seed(
    page,
    {
      exercises: [archived],
      workoutTemplates: [program('t', 'Push', 'Dips', 'Bench press')],
    },
    '/gym/templates',
  );
  await expect(programs(page)).toContainText('archived exercise');
  await button(page, 'Edit: Push').click();
  await button(page, 'Replace: Dips').click();
  const field = page.getByRole('combobox', { name: 'Instead of Dips' });
  await expect(field).toBeFocused();
  await field.fill('push-ups');
  await page.keyboard.press('Enter');
  await expect(names(page)).toHaveText(['Push-ups', 'Bench press']);
  await expect(
    dialog(page).getByLabel('Push-ups, set 1, target reps'),
  ).toHaveValue('8');
  await button(page, 'Save').click();
  await expect(programs(page)).not.toContainText('archived');
});

test('two tabs keep the templates of both', async ({ page, context }) => {
  await seed(
    page,
    { workoutTemplates: [program('a', 'One', 'Dips')] },
    '/gym/templates',
  );
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/gym/templates');
  await button(page, 'Edit: One').click();
  await dialog(page).getByLabel('Name').fill('One more');
  await button(other, 'Duplicate: One').click();
  await button(page, 'Save').click();
  for (const tab of [page, other])
    await expect(programs(tab).locator('h3')).toHaveText([
      'One (copy)',
      'One more',
    ]);
});

test('a template comes back from a backup', async ({ page }) => {
  await seed(
    page,
    { workoutTemplates: [program('t', 'Legs', 'Squats')] },
    '/gym/templates',
  );
  const before = await stored(page);
  await openSettings(page, 'Data and backup');
  const download = page.waitForEvent('download');
  await button(page, 'Export all data').click();
  const text = await readFile(await (await download).path(), 'utf8');
  await button(page, 'Close').click();
  await button(page, 'Archive: Legs').click();
  await page.getByText('Archive, 1 template').click();
  await button(page, 'Delete: Legs').click();
  await expect(programs(page)).toHaveCount(0);

  await openSettings(page, 'Data and backup');
  await page.getByLabel('Backup file').setInputFiles({
    name: 'copy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  await expect(
    dialog(page).getByRole('row', { name: /^Workout templates/ }),
  ).toBeVisible();
  await button(page, 'Replace the planner').click();
  await expect(programs(page).locator('h3')).toHaveText('Legs');
  const after = await stored(page);
  expect(after.workoutTemplates).toEqual(before.workoutTemplates);
  expect(after.templates).toEqual(before.templates);
});
