import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { contentUrl, loadContent } from './load.ts';

// The store `library` alone
const saved = new Map<string, string>();
let isBroken = false;
vi.mock('@/shared/lib/index.ts', async (original) => ({
  ...(await original<object>()),
  inDatabase: (
    _stores: string[],
    _mode: string,
    work: (use: () => unknown) => unknown,
  ) =>
    isBroken
      ? Promise.reject(new Error('No database'))
      : Promise.resolve(
          work(() => ({
            get: (key: string) => saved.get(key),
            put: (text: string, key: string) => saved.set(key, text),
          })),
        ),
}));

const url = contentUrl('one.md');
const parse = (text: string) => {
  if (text === 'damaged') throw new Error('Damaged');
  return { text };
};
const answer = (text: string, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(text, { status }))),
  );
const offline = () =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
  );
const load = (onCopy = vi.fn(), signal = new AbortController().signal) =>
  loadContent('one.md', parse, signal, onCopy);

beforeEach(() => {
  saved.clear();
  isBroken = false;
});
afterEach(() => vi.unstubAllGlobals());

it('shows the saved copy without waiting for the network, then the newer text', async () => {
  saved.set(url, 'old');
  let arrive = (_: Response) => {};
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          arrive = resolve;
        }),
    ),
  );
  const onCopy = vi.fn();
  const result = load(onCopy);
  await vi.waitFor(() =>
    expect(onCopy).toHaveBeenCalledWith({ data: { text: 'old' }, notice: '' }),
  );
  arrive(new Response('new'));
  expect(await result).toEqual({ data: { text: 'new' }, notice: '' });
  expect(saved.get(url)).toBe('new');
});

it('gives the same data when nothing has changed, so nothing is drawn anew', async () => {
  saved.set(url, 'same');
  answer('same');
  const onCopy = vi.fn<(content: { data: { text: string } }) => void>();
  const result = await load(onCopy);
  expect(result?.data).toBe(onCopy.mock.calls[0]?.[0].data);
});

it('says when only the copy is there, and fails when there is none', async () => {
  offline();
  await expect(load()).rejects.toThrow('Failed to fetch');
  saved.set(url, 'damaged');
  await expect(load()).rejects.toThrow('Failed to fetch');
  saved.set(url, 'old');
  expect(await load()).toMatchObject({
    data: { text: 'old' },
    notice: expect.stringContaining('saved copy') as string,
  });
});

it('works without the database and tells about it', async () => {
  isBroken = true;
  answer('new');
  const onCopy = vi.fn();
  expect(await load(onCopy)).toEqual({
    data: { text: 'new' },
    notice: 'Offline storage unavailable.',
  });
  expect(onCopy).not.toHaveBeenCalled();
});

it('has nothing to show once the document is gone', async () => {
  saved.set(url, 'old');
  answer('', 404);
  expect(await load()).toBeNull();
});

it('shows nothing after the page was left', async () => {
  saved.set(url, 'old');
  offline();
  const page = new AbortController();
  const onCopy = vi.fn();
  const result = load(onCopy, page.signal);
  page.abort();
  await expect(result).rejects.toThrow();
  expect(onCopy).not.toHaveBeenCalled();
});
