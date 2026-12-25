// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { startLoadingAhead } from '@/shared/lib/index.ts';
import { lazyDialog } from './lazyDialog.tsx';

const Hello = ({ name }: { name: string }) => <p>Hello, {name}</p>;

it('waits for its file, and opens at once when that is there', async () => {
  const arrive: (() => void)[] = [];
  const load = vi.fn(
    () =>
      new Promise<{ default: typeof Hello }>((resolve) => {
        arrive.push(() => resolve({ default: Hello }));
      }),
  );
  const Dialog = lazyDialog(load);
  expect(load).not.toHaveBeenCalled();
  startLoadingAhead();
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));

  const { unmount } = render(<Dialog name="Ann" />); // before it has arrived
  expect(screen.queryByText('Hello, Ann')).toBeNull();
  await act(async () => {
    arrive.forEach((done) => done());
    await Promise.resolve();
  });
  expect(await screen.findByText('Hello, Ann')).toBeTruthy();
  unmount();

  render(<Dialog name="Bob" />); // at once: it is there
  expect(screen.getByText('Hello, Bob')).toBeTruthy();
});

it('is tried again after a failure', async () => {
  const load = vi
    .fn<() => Promise<{ default: typeof Hello }>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ default: Hello });
  const Dialog = lazyDialog(load); // the app has started: it is loaded ahead at once
  await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
  await Promise.resolve();
  render(<Dialog name="Ann" />);
  expect(await screen.findByText('Hello, Ann')).toBeTruthy();
  expect(load).toHaveBeenCalledTimes(2);
});
