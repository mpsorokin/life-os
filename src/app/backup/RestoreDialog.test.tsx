// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  cleanStart,
  examplePlanner,
} from '@/entities/planner/index.ts';
import type { Backup } from './backup.ts';

// theme.ts asks for the scheme of the system when it is loaded.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => {},
}));
const restore = vi.hoisted(() => ({
  restoreBackup: vi.fn<(backup: unknown) => Promise<void>>(),
  previousSince: vi.fn<() => Promise<number | null | undefined>>(),
}));
vi.mock('./restore.ts', () => restore);

let RestoreDialog: typeof import('./RestoreDialog.tsx').default;
let makeBackup: typeof import('./backup.ts').makeBackup;
beforeAll(async () => {
  RestoreDialog = (await import('./RestoreDialog.tsx')).default;
  ({ makeBackup } = await import('./backup.ts'));
});

const day = '2026-12-24';
const plan = cleanStart(examplePlanner(day), day);
const task = {
  ...{ id: 'a', title: 'A', date: day, time: null },
  ...{ dir: 'life' as const, done: false },
};
const [onClose, onDone] = [vi.fn(), vi.fn()];
const start = () => changePlanner(() => ({ ...plan, tasks: [task] }));
beforeEach(async () => {
  vi.clearAllMocks();
  restore.restoreBackup.mockResolvedValue();
  restore.previousSince.mockResolvedValue(null);
  // The storage was emptied behind the back of the plan: the first change finds it out.
  start();
  await new Promise((resolve) => setTimeout(resolve));
  start();
});
const open = async (parts: Partial<Backup> = {}) => {
  render(
    <RestoreDialog
      backup={{
        ...makeBackup([]),
        planner: { ...plan, tasks: [task, { ...task, id: 'b' }] },
        ...parts,
      }}
      hasPlanner
      onClose={onClose}
      onDone={onDone}
    />,
  );
  await act(async () => {});
};
const press = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  await act(async () => {});
};

it('shows what would change and touches nothing until it is confirmed', async () => {
  restore.previousSince.mockResolvedValue(Date.now());
  await open();
  const row = screen.getByRole('rowheader', { name: /^tasks$/i }).parentElement;
  expect([...(row?.children ?? [])].map((cell) => cell.textContent)).toEqual([
    expect.stringMatching(/tasks/i),
    '1',
    '2',
  ]);
  expect(screen.getByText(/only one is kept/)).toBeTruthy();
  await press('Cancel');
  expect(onClose).toHaveBeenCalledOnce();
  expect(restore.restoreBackup).not.toHaveBeenCalled();
});

it('waits for the answer about an earlier planner, and says when there is none', async () => {
  let answer: (at: undefined) => void = () => {};
  restore.previousSince.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  await open();
  const replace = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Replace the planner',
  });
  expect(replace.disabled).toBe(true);
  await act(async () => {
    answer(undefined);
    await Promise.resolve();
  });
  expect(replace.disabled).toBe(false);
  expect(screen.getByText(/did not say/)).toBeTruthy();
});

it('stops the timer of the copy unless it is told to keep it', async () => {
  const entry = {
    ...{ id: 'call', project: null, note: 'Call', date: day },
    ...{ start: Date.now() - 60_000, end: null },
  };
  // The dialog stays open to be used twice.
  restore.restoreBackup.mockRejectedValueOnce(new Error('No room.'));
  await open({ planner: { ...plan, time: [entry] } });
  await press('Replace the planner');
  await press('Keep it running');
  await press('Replace the planner');
  const ends = restore.restoreBackup.mock.calls.map(
    ([given]) => (given as Backup).planner.time[0]?.end,
  );
  expect(ends).toEqual([expect.any(Number), null]);
});

it('says why it did not work and can be tried again', async () => {
  restore.restoreBackup.mockRejectedValueOnce(new Error('No room.'));
  await open();
  await press('Replace the planner');
  expect(screen.getByRole('alert').textContent).toBe('No room.');
  expect(onDone).not.toHaveBeenCalled();
  await press('Replace the planner');
  expect(restore.restoreBackup).toHaveBeenCalledTimes(2);
  expect(onClose).toHaveBeenCalledOnce();
});
