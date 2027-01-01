import {
  button,
  expect,
  noSideScroll,
  NOW,
  openDaySummary,
  openPlannerDay,
  openSettings,
  region,
  saveToday,
  standaloneLine,
  horizontalLine,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Events, blocks and reminders, free time, the load of a day and its end at night
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const dialog = (page: Page) => page.getByRole('dialog');
const save = async (page: Page) => {
  await dialog(page)
    .getByRole('button', { name: /^(Save|Add)$/ })
    .click();
  await expect(dialog(page)).toHaveCount(0);
};

async function start(page: Page, path = '/') {
  await page.clock.setFixedTime(NOW);
  await page.goto(path);
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
}

// The WebKit of Playwright may take almost five seconds to open the database again
// after a change, as long as an expectation waits. So the page is waited for here.
async function open(page: Page, path: string) {
  await storedPlan(page);
  await page.goto(path);
  await expect(page.getByLabel('Quick add a task')).toBeVisible({
    timeout: 15_000,
  });
}

interface NewEvent {
  kind: 'Event' | 'Block' | 'Reminder';
  title: string;
  from: string;
  to?: string;
}

async function addEvent(page: Page, { kind, title, from, to }: NewEvent) {
  await button(page, 'Add a task').first().click();
  await dialog(page).getByRole('button', { name: kind, exact: true }).click();
  await page.getByLabel('What it is').fill(title);
  if (to) {
    await page.getByLabel('Starts at').fill(from);
    await page.getByLabel('Ends at').fill(to);
  } else {
    await page.getByLabel('Time', { exact: true }).fill(from);
  }
  await save(page);
}

async function addFreeTime(page: Page) {
  await button(page, 'Customize Today').click();
  await button(page, 'Add: Free time').click();
  await saveToday(page);
}

// `minutes` as the value of the field
async function addTask(
  page: Page,
  title: string,
  { minutes, time }: { minutes?: number; time?: string },
) {
  await button(page, 'Add a task').first().click();
  await page.getByLabel('What to do').fill(title);
  if (time) await page.getByLabel(/^Time/).fill(time);
  if (minutes)
    await page.getByLabel('How long it takes').selectOption(String(minutes));
  await save(page);
}

test('an event takes time and is not a task', async ({ page }) => {
  await start(page);
  await standaloneLine(page);
  await openDaySummary(page);
  const summary = page.locator('.summary');
  await addEvent(page, {
    kind: 'Event',
    title: 'Dentist',
    from: '16:00',
    to: '17:00',
  });
  await addEvent(page, { kind: 'Reminder', title: 'Call home', from: '18:00' });
  const line = page.locator('.ribbon');
  await expect(
    page.getByRole('button', { name: 'Dentist, 16:00–17:00, event' }),
  ).toBeAttached();
  await expect(
    page.getByRole('button', { name: 'Call home, 18:00, reminder' }),
  ).toBeAttached();
  await expect(line.first()).toBeVisible();
  // 8:00 to 22:00 is 14 hours.
  await expect(summary).toContainText('1 h of 14 h, 13 h left');
  await expect(region(page, 'Day summary')).toContainText(/0\/0|No plan/);
  expect(await noSideScroll(page)).toBe(true);

  // The start takes the end along, and a wrong end is not saved.
  await page.getByRole('button', { name: /^Dentist, / }).press('Enter');
  await page.getByLabel('Starts at').fill('16:30');
  await expect(page.getByLabel('Ends at')).toHaveValue('17:30');
  await page.getByLabel('Ends at').fill('16:00');
  await expect(dialog(page)).toContainText('It has to end after it starts.');
  await expect(button(page, 'Save')).toBeDisabled();
  await page.getByLabel('Ends on').fill('2026-12-25');
  await expect(dialog(page)).toContainText('Takes 23 h 30 min.');
  await save(page);
  await open(page, '/?day=2026-12-25');
  await horizontalLine(page);
  await expect(
    page.getByRole('button', { name: /^Dentist, .*event$/ }),
  ).toBeAttached();
  expect((await storedPlan(page))?.match(/"Dentist"/g)).toHaveLength(1);
});

test('what is typed stays when a task turns into an event', async ({
  page,
}) => {
  await start(page);
  await button(page, 'Add a task').first().click();
  await page.getByLabel('What to do').fill('Yoga');
  await page.getByLabel(/^Time/).fill('00:30');
  await page.getByLabel('After midnight, on 25 December').check();
  await button(page, 'Block').click();
  await expect(page.getByLabel('What it is')).toHaveValue('Yoga');
  // An event has its real date.
  await expect(page.getByLabel('Starts on')).toHaveValue('2026-12-25');
  await expect(page.getByLabel('Ends at')).toHaveValue('01:30');
  await button(page, 'Task').click();
  await expect(page.getByLabel('What to do')).toHaveValue('Yoga');
});

test('a free window takes a task, and undo gives it back', async ({ page }) => {
  await start(page);
  await openSettings(page, 'Calendar');
  await page.getByLabel('Time for plans from').fill('13:00');
  await page.getByLabel('Time for plans to').fill('18:00');
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);
  await addFreeTime(page);
  await standaloneLine(page);
  await addEvent(page, {
    kind: 'Event',
    title: 'Call',
    from: '14:30',
    to: '15:30',
  });
  await addEvent(page, {
    kind: 'Block',
    title: 'Rest',
    from: '17:00',
    to: '17:30',
  });
  await addTask(page, 'Read a chapter', { minutes: 75 });
  await addTask(page, 'Tidy the desk', {});

  const card = region(page, 'Free time');
  const windows = card.getByRole('listitem');
  await expect(windows).toHaveText([
    /14:15–14:30.*15 min/,
    /15:30–17:00.*1 h 30 min/,
    /17:30–18:00.*30 min/,
  ]);
  await expect(card).toContainText('Still to place: 2 tasks, 1 h 15 min');

  // Only one window is long enough for 75 minutes.
  await windows.nth(2).getByRole('button').click();
  await expect(dialog(page)).toContainText('1 longer task would not fit');
  await expect(dialog(page)).toContainText('no estimate');
  await page.keyboard.press('Escape');
  await windows.nth(1).getByRole('button').press('Enter');
  const put = button(page, 'Put here for 1 h 15 min: Read a chapter');
  await put.click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Read a chapter, 15:30–16:45' }),
  ).toBeAttached();
  await expect(windows.nth(1)).toContainText('16:45–17:00');
  await button(page, 'Undo').click();
  await expect(windows.nth(1)).toContainText('15:30–17:00');

  // The time goes by while the window is open.
  await windows.nth(0).getByRole('button').click();
  await page.clock.setFixedTime(new Date('2026-12-24T14:20:00+03:00'));
  await button(page, 'Put here for 15 min: Tidy the desk').click();
  await expect(page.getByRole('alert')).toContainText('nothing was changed');
  await dialog(page)
    .getByRole('button', { name: /^15:30–17:00/ })
    .click();
  await button(page, 'Put here for 30 min: Tidy the desk').click();
  await expect(
    page.getByRole('button', { name: 'Tidy the desk, 15:30–16:00' }),
  ).toBeAttached();
  expect(await noSideScroll(page)).toBe(true);
});

test('at 00:30 the plan of the evening is still open', async ({ page }) => {
  await start(page);
  await openSettings(page, 'Calendar');
  await page.getByLabel('A day ends').selectOption('At 3:00, next day');
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);
  await standaloneLine(page);
  await page.getByLabel('Quick add a task').fill('Pack the bag fri 01:00');
  await page.keyboard.press('Enter');
  await page.clock.setFixedTime(new Date('2026-12-26T00:30:00+03:00'));
  await open(page, '/');
  await expect(page.locator('.hero-day[aria-current]')).toHaveAccessibleName(
    'Friday, 25 December, today',
  );
  await horizontalLine(page);
  await expect(
    page.getByRole('button', {
      name: 'Pack the bag, 26 December · 01:00–02:00',
    }),
  ).toBeAttached();

  await button(page, 'Add a task').first().click();
  await button(page, 'Event').click();
  await page.getByLabel('What it is').fill('Night call');
  await page.getByLabel('Starts on').fill('2026-12-26');
  await page.getByLabel('Starts at').fill('00:45');
  await page.getByLabel('Ends at').fill('01:00');
  await expect(dialog(page)).toContainText('In the plan of 25 December.');
  await save(page);
  await expect(
    page.getByRole('button', {
      name: 'Night call, 26 December · 00:45–01:00, event',
    }),
  ).toBeAttached();
  expect(await storedPlan(page)).toContain(
    '"date":"2026-12-26","time":"00:45"',
  );

  // At three the next day begins, and the call is not shown twice.
  await page.clock.setFixedTime(new Date('2026-12-26T03:00:00+03:00'));
  await open(page, '/');
  await expect(page.locator('.hero-day[aria-current]')).toHaveAccessibleName(
    'Saturday, 26 December, today',
  );
  await horizontalLine(page);
  await expect(page.getByRole('button', { name: /^Night call/ })).toHaveCount(
    0,
  );
});

test('the load of a day in the planner', async ({ page, isMobile }) => {
  await start(page, '/planner');
  await openSettings(page, 'Calendar');
  await page.getByLabel('Time for plans from').fill('10:00');
  await page.getByLabel('Time for plans to').fill('18:00');
  await button(page, 'Save').click();
  await expect(dialog(page)).toHaveCount(0);
  await open(page, '/?day=2026-12-25');
  await addTask(page, 'Long work', { time: '10:00', minutes: 240 });
  await addTask(page, 'Emails', { time: '14:00', minutes: 120 });
  await addTask(page, 'More work', { minutes: 180 });
  await open(page, '/planner');
  await openPlannerDay(page, 'Friday, 25 December');
  const friday = region(page, 'Friday, 25 December');
  await expect(friday.locator('.load-mark')).toHaveText('9 h of 8 h1 h over');
  await open(page, '/?day=2026-12-25');
  await openDaySummary(page);
  const load = region(page, 'Load of the day');
  await expect(load).toContainText('112.5%');
  await expect(load).toContainText('1 h more than the day holds');

  await open(page, '/planner/hours?day=2026-12-25');
  await expect(page.locator('.load-mark').first()).toBeVisible();
  if (!isMobile) expect(await noSideScroll(page)).toBe(true);
});
