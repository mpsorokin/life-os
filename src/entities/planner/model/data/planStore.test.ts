// @vitest-environment jsdom
// Without IndexedDB, as here, the plan stays in localStorage. The rules for two tabs
// and for what does not fit are the same. The database itself is tested in e2e.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanChange } from './history.ts';
import type { Planner, Task } from '../types.ts';

// Every tab loads the modules anew, which takes seconds on a busy CI machine.
vi.setConfig({ testTimeout: 20_000 });

const KEY = 'planner:data';
type Tab = typeof import('./planStore.ts') &
  Pick<
    typeof import('@/shared/lib/index.ts'),
    'unsavedStore' | 'conflictStore'
  > &
  Pick<typeof import('@/shared/lib/index.ts'), 'settleConflicts'>;

// Modules loaded anew are another tab: they share only the storage. Those of the
// tests before are closed.
const listeners: Parameters<typeof window.addEventListener>[] = [];
const listen = window.addEventListener.bind(window);
const closeTabs = () => {
  for (const [type, listener] of listeners.splice(0))
    window.removeEventListener(type, listener);
};
beforeEach(() => {
  vi.restoreAllMocks();
  closeTabs();
  window.addEventListener = ((...args: (typeof listeners)[number]) => {
    listeners.push(args);
    listen(...args);
  }) as typeof window.addEventListener;
});

async function openTab(): Promise<Tab> {
  vi.resetModules();
  const shared = await import('@/shared/lib/index.ts');
  const store = await import('./planStore.ts');
  await store.openPlan();
  return { ...store, ...shared };
}
const task = (id: string, title = id): Task => ({
  id: `own-${id}`,
  title,
  date: null,
  time: null,
  dir: 'life',
  done: false,
});
const plan = (tab: Tab): Planner =>
  tab.planStore.get() ?? tab.exampleOn('2026-12-24');
const add = (tab: Tab, ...tasks: Task[]) =>
  tab.planStore.set({
    ...plan(tab),
    tasks: [
      ...plan(tab).tasks.filter(({ id }) => !tasks.some((t) => t.id === id)),
      ...tasks,
    ],
  });
const own = (planner: Planner | null) =>
  planner?.tasks.filter(({ id }) => id.startsWith('own-')).map((t) => t.title);
const inPlace = () =>
  own(
    (
      JSON.parse(localStorage.getItem(KEY) ?? 'null') as {
        plan: Planner;
      } | null
    )?.plan ?? null,
  );
const settled = () => new Promise((resolve) => setTimeout(resolve, 5));
const tell = () =>
  window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
const full = () => {
  const write = localStorage.setItem.bind(localStorage);
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    key,
    value,
  ) {
    if (key === KEY) throw new Error('quota');
    write(key, value);
  });
};

it('stores several changes in a row and reads them at the next start', async () => {
  const tab = await openTab();
  expect(tab.planStore.get()).toBeNull();
  add(tab, task('a'));
  add(tab, task('b'));
  expect(own(plan(tab))).toEqual(['a', 'b']); // at once
  await settled();
  expect(own((await openTab()).planStore.get())).toEqual(['a', 'b']);
});

it('puts a change on top of what another tab was faster to store', async () => {
  const [one, two] = [await openTab(), await openTab()];
  add(one, task('a'));
  await settled();
  add(two, task('b')); // it has not heard of the first one
  await settled();
  expect(inPlace()).toEqual(['a', 'b']);
  expect(own(plan(two))).toEqual(['a', 'b']);
  tell();
  await settled();
  expect(own(plan(one))).toEqual(['a', 'b']);
});

describe('the history of a change', () => {
  const record = (id: string): PlanChange => ({
    id,
    at: 1,
    day: '2026-12-24',
    where: '',
    events: [],
  });
  const change = (tab: Tab, id: string) =>
    tab.planStore.change(
      { ...plan(tab), tasks: [...plan(tab).tasks, task(id)] },
      record(id),
    );
  const waiting = (tab: Tab) => tab.planStore.waiting().map(({ id }) => id);

  it('waits with the change until there is room for both', async () => {
    const tab = await openTab();
    const setItem = full();
    change(tab, 'a');
    await tab.planStore.settled();
    expect(waiting(tab)).toEqual(['a']);
    setItem.mockRestore();
    change(tab, 'b');
    expect(waiting(tab)).toEqual(['a', 'b']);
    await tab.planStore.settled();
    expect(waiting(tab)).toEqual([]);
    expect(inPlace()).toEqual(['a', 'b']);
  });

  it('is given up together with the change', async () => {
    const [mine, other] = [await openTab(), await openTab()];
    const setItem = full();
    change(mine, 'mine');
    await settled();
    setItem.mockRestore();
    add(other, task('other'));
    await settled();
    tell();
    await settled();
    expect(waiting(mine)).toEqual(['mine']);
    expect(await mine.settleConflicts('other')).toBe(true);
    expect(waiting(mine)).toEqual([]);
  });

  it('is left with the change by a tab that is closed', async () => {
    const tab = await openTab();
    change(tab, 'a');
    const [key = ''] = Object.keys(localStorage).filter((k) =>
      k.includes(':late:'),
    );
    expect(JSON.parse(localStorage.getItem(key) ?? '')).toMatchObject({
      history: [{ id: 'a' }],
    });
  });

  it('does not wait for ever after a change and its undo in one step', async () => {
    const tab = await openTab();
    const before = tab.planStore.get();
    change(tab, 'a');
    tab.planStore.change(before, record('undo'));
    await tab.planStore.settled();
    expect(waiting(tab)).toEqual([]);
    expect(tab.planStore.get()).toBe(before);
  });
});

describe('a tab that was closed before its change was stored', () => {
  const notes = () =>
    Object.entries(localStorage as unknown as Record<string, string>).filter(
      ([key]) => key.includes(':late:'),
    );
  // Leaves the storage as it was right after the change
  async function closed() {
    const tab = await openTab();
    add(tab, task('a'));
    const left = notes();
    expect(left).toHaveLength(1);
    await settled();
    expect(notes()).toEqual([]);
    closeTabs();
    localStorage.clear();
    return left;
  }

  it('leaves it to the next start, once', async () => {
    for (const [key, text] of await closed()) localStorage.setItem(key, text);
    const next = await openTab();
    expect(own(plan(next))).toEqual(['a']);
    expect(inPlace()).toEqual(['a']);
    expect(notes()).toEqual([]);
    next.planStore.set({ ...plan(next), tasks: [] });
    await settled();
    expect(own(plan(await openTab()))).toEqual([]);
  });

  it('leaves it to another open tab', async () => {
    const [[key = '', text = ''] = []] = await closed();
    const other = await openTab();
    vi.useFakeTimers();
    localStorage.setItem(key, text);
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: text }));
    expect(own(plan(other))).toEqual([]);
    await vi.advanceTimersByTimeAsync(1100);
    vi.useRealTimers();
    expect(own(plan(other))).toEqual(['a']);
    expect(inPlace()).toEqual(['a']);
    expect(notes()).toEqual([]);
  });

  it('is not counted on when there is no room', async () => {
    const tab = await openTab();
    full();
    add(tab, task('a'));
    await settled();
    expect(tab.unsavedStore.get()).toEqual(['data']);
    expect(notes()).toEqual([]);
  });
});

it('does not write over a plan that it cannot read', async () => {
  localStorage.setItem(KEY, '{oops');
  expect((await openTab()).planStore.problem()).toBe('broken');
  localStorage.setItem(KEY, '{"plan":[]}');
  expect((await openTab()).planStore.problem()).toBe('unknown');

  // A newer version of the app wrote it while this tab was open.
  localStorage.removeItem(KEY);
  const tab = await openTab();
  localStorage.setItem(KEY, '{"plan":[]}');
  add(tab, task('a'));
  await settled();
  expect(tab.planStore.problem()).toBe('unknown');
  expect(localStorage.getItem(KEY)).toBe('{"plan":[]}');
});

describe('a plan of version 0.24', () => {
  const workout = (sets: unknown[]) => ({
    id: 'own-w',
    date: '2026-12-20',
    name: 'Workout',
    done: false,
    items: [{ exercise: 'Dips', sets }],
  });
  const setsIn = (tab: Tab) =>
    plan(tab)
      .workouts.find(({ id }) => id === 'own-w')
      ?.items[0]?.sets.map(({ id, reps, completed }) => [id, reps, completed]);
  const old = async () => ({
    ...plan(await openTab()),
    workouts: [workout([10, null])],
  });

  it('is stored in the new form with the first change', async () => {
    const text = JSON.stringify(await old());
    localStorage.setItem(KEY, text);
    const tab = await openTab();
    const sets = [
      ['own-w-0-0', 10, true],
      ['own-w-0-1', null, false],
    ];
    expect(setsIn(tab)).toEqual(sets);
    expect(localStorage.getItem(KEY)).toBe(text);
    add(tab, task('a'));
    await settled();
    expect(JSON.parse(localStorage.getItem(KEY) ?? '')).toMatchObject({
      format: 7,
    });
    expect(setsIn(await openTab())).toEqual(sets);
  });

  it('takes a change that a closed tab of that version has left', async () => {
    localStorage.setItem(KEY, JSON.stringify(await old()));
    const row = {
      table: 'workouts',
      key: ['own-w'],
      value: workout([10, 9]),
    };
    localStorage.setItem(
      'planner:late:x',
      JSON.stringify({ upsert: [row], remove: [], order: {} }),
    );
    expect(setsIn(await openTab())).toEqual([
      ['own-w-0-0', 10, true],
      ['own-w-0-1', 9, true],
    ]);
  });

  it('gets the exercises of such a change into the catalogue', async () => {
    localStorage.setItem(KEY, JSON.stringify(await old()));
    const value = {
      ...workout([10]),
      items: [
        { exercise: 'pullups', sets: [10] },
        { exercise: 'Hummer', sets: [8] },
      ],
    };
    const row = { table: 'workouts', key: ['own-w'], value };
    localStorage.setItem(
      'planner:late:x',
      JSON.stringify({ upsert: [row], remove: [], order: {} }),
    );
    const tab = await openTab();
    await settled();
    const items = plan(tab).workouts.find(({ id }) => id === 'own-w')?.items;
    expect(items?.map((i) => i.exerciseId)).toEqual(['pull-ups', 'own:hummer']);
    expect(plan(tab).exercises).toMatchObject([{ name: 'Hummer' }]);
  });
});

it('does not write over a format that comes later', async () => {
  const tab = await openTab();
  add(tab, task('a'));
  await settled();
  const later = JSON.stringify({ format: 8, plan: plan(tab) });
  localStorage.setItem(KEY, later);
  add(tab, task('b'));
  await settled();
  expect(tab.planStore.problem()).toBe('unknown');
  expect(localStorage.getItem(KEY)).toBe(later);
  expect((await openTab()).planStore.problem()).toBe('unknown');
});

it('says that the plan did not open if it was moved to the database', async () => {
  localStorage.setItem('planner:planMoved', 'true');
  expect((await openTab()).planStore.problem()).toBe('closed');
});

describe('a change that did not fit, and one of another tab', () => {
  async function conflict() {
    const [mine, other] = [await openTab(), await openTab()];
    const setItem = full();
    add(mine, task('mine'));
    await settled();
    expect(mine.unsavedStore.get()).toEqual(['data']);
    setItem.mockRestore();
    add(other, task('other'));
    await settled();
    tell();
    await settled();
    expect(mine.conflictStore.get()).toEqual(['data']);
    return mine;
  }

  it('keeps both until one is chosen', async () => {
    const tab = await conflict();
    add(tab, task('more'));
    await settled();
    expect(inPlace()).toEqual(['other']);
    expect(own(plan(tab))).toEqual(['mine', 'more']);
    expect(own(tab.planStore.written())).toEqual(['other']);
  });

  it('goes on with this one, once there is room', async () => {
    const tab = await conflict();
    const setItem = full();
    expect(await tab.settleConflicts('this')).toBe(false);
    setItem.mockRestore();
    expect(own(tab.planStore.written())).toEqual(['other']);
    expect(await tab.settleConflicts('this')).toBe(true);
    expect(inPlace()).toEqual(['mine']);
    expect(tab.unsavedStore.get()).toEqual([]);
  });

  it('tries again with a change made during a try that fails', async () => {
    const tab = await openTab();
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation((key) => {
        if (key !== KEY) return;
        setItem.mockRestore();
        add(tab, task('b'));
        throw new Error('quota');
      });
    add(tab, task('a'));
    await settled();
    expect(inPlace()).toEqual(['a', 'b']);
    expect(tab.unsavedStore.get()).toEqual([]);
  });

  it('goes on with the other one', async () => {
    const tab = await conflict();
    expect(await tab.settleConflicts('other')).toBe(true);
    expect(own(plan(tab))).toEqual(['other']);
    add(tab, task('next'));
    await settled();
    expect(inPlace()).toEqual(['other', 'next']);
  });
});

describe('a change that is stored or not made', () => {
  const withTask = (planner: Planner, id: string) => ({
    ...planner,
    tasks: [...planner.tasks, task(id)],
  });
  async function started() {
    const tab = await openTab();
    add(tab, task('a'));
    await settled();
    return tab;
  }

  it('is seen once it is stored', async () => {
    const tab = await started();
    const before = plan(tab);
    const answer = tab.storeOrNothing(before, withTask(before, 'b'));
    expect(own(plan(tab))).toEqual(['a']);
    expect(await answer).toBe('stored');
    expect(own(plan(tab))).toEqual(['a', 'b']);
    expect(inPlace()).toEqual(['a', 'b']);
  });

  it('leaves everything as it was if there is no room', async () => {
    const tab = await started();
    const before = plan(tab);
    const text = localStorage.getItem(KEY);
    const setItem = full();
    expect(await tab.storeOrNothing(before, withTask(before, 'b'))).toBe(
      'failed',
    );
    expect(plan(tab)).toBe(before);
    expect(tab.unsavedStore.get()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe(text);
    setItem.mockRestore();
    add(tab, task('c'));
    await settled();
    expect(inPlace()).toEqual(['a', 'c']);
  });

  it('is not put on top of what another tab has stored', async () => {
    const [mine, other] = [await started(), await openTab()];
    const before = plan(mine);
    add(other, task('other'));
    await settled();
    expect(await mine.storeOrNothing(before, withTask(before, 'b'))).toBe(
      'changed',
    );
    expect(own(plan(mine))).toEqual(['a', 'other']); // ready to be compared anew
    expect(inPlace()).toEqual(['a', 'other']);
    expect(await mine.storeOrNothing(before, withTask(before, 'b'))).toBe(
      'changed',
    );
  });

  it('keeps a change made on the page meanwhile', async () => {
    const tab = await started();
    const before = plan(tab);
    const write = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation((key, value) => {
        if (key !== KEY) return;
        write.mockRestore();
        add(tab, task('c'));
        localStorage.setItem(key, value);
      });
    expect(await tab.storeOrNothing(before, withTask(before, 'b'))).toBe(
      'stored',
    );
    await settled();
    expect(own(plan(tab))).toEqual(['a', 'b', 'c']);
    expect(inPlace()).toEqual(['a', 'b', 'c']);
    expect(Object.keys(localStorage).filter((k) => k.includes('late'))).toEqual(
      [],
    );
  });
});

it('keeps the marks of this device apart from the settings', async () => {
  const { besidePlan } = await openTab();
  expect(besidePlan({ data: '{}', 'late:x': '{}', theme: '"dark"' })).toEqual({
    theme: '"dark"',
    planMoved: 'true',
  });
  expect(besidePlan({ planMoved: 'true' })).toEqual({});
});

describe('the course in two tabs', () => {
  const lesson = (n: number) => `python-ai-i1-${n}`;
  type Part = 'theory' | 'practice';
  const mark = async (tab: Tab, n: number, parts: Part[]) => {
    const { setLessonPart, syncCourse } =
      await import('../growth/courseProgress.ts');
    const day = '2026-12-24';
    const before = plan(tab);
    const after = parts.reduce(
      (p, part) => setLessonPart(p, lesson(n), part, day),
      before,
    );
    tab.planStore.set(syncCourse(before, after, day));
  };
  const both: Part[] = ['theory', 'practice'];
  const state = (tab: Tab) => ({
    steps: plan(tab)
      .trees.flatMap(({ skills }) => skills)
      .flatMap(({ steps }) => steps)
      .flatMap(({ id, done }) =>
        done && id.startsWith('python-ai') ? id : [],
      ),
    lessons: plan(tab)
      .lessons.flatMap(({ id, theory, practice }) =>
        theory && practice ? id : [],
      )
      .sort(),
  });

  it('keeps the lessons that were finished in each of them', async () => {
    const [one, two] = [await openTab(), await openTab()];
    await mark(one, 1, both);
    await mark(two, 2, both); // it has not heard of the first one
    await settled();
    const three = await openTab();
    await mark(three, 3, both);
    await settled();
    const all = [lesson(1), lesson(2), lesson(3)];
    expect(state(three)).toEqual({ steps: all, lessons: all });
    expect(state(await openTab())).toEqual({ steps: all, lessons: all });
  });

  it('puts the two halves of one lesson together', async () => {
    const [one, two] = [await openTab(), await openTab()];
    await mark(one, 1, ['theory']);
    await settled();
    await mark(two, 1, ['practice']);
    await settled();
    expect(state(two)).toEqual({ steps: [lesson(1)], lessons: [lesson(1)] });
    expect(state(await openTab())).toEqual(state(two));
  });
});
