// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  changeDocument,
  readingStore,
  readReading,
  type DocumentInfo,
} from '@/entities/reading/index.ts';
import Library from './Library.tsx';

const make = (id: string, change: Partial<DocumentInfo>): DocumentInfo => ({
  id,
  title: id,
  description: 'About ' + id,
  language: 'fr',
  category: 'stories',
  level: 'B1–B2',
  tags: [],
  createdAt: '2026-12-25',
  updatedAt: '2026-12-25',
  path: `general/${id}.md`,
  words: 100,
  minutes: 8,
  ...change,
});
const docs = [
  make('phuket', { tags: ['thailand'] }),
  make('journal', { category: 'newspapers' }),
  make('rain', { language: 'zh', level: 'HSK 1–2', minutes: 3 }),
];
const python = [
  make('python-ai-module-2', {}),
  make('python-core-001', {}),
  make('python-ai-module-1', {}),
  make('python-ai-program', {}),
];

beforeEach(() => {
  const Observer = class {
    observe() {}
    disconnect() {}
  };
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
  window.scrollBy = () => {};
  readingStore.set(readReading(null));
});

function open(address = '/reading', texts = docs) {
  const router = createMemoryRouter(
    [{ path: '/reading/:id?', element: <Library docs={texts} /> }],
    { initialEntries: [address] },
  );
  render(<RouterProvider router={router} />);
  return router;
}
const titles = () =>
  screen.queryAllByRole('article').map((item) => item.dataset.id);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

it('keeps linked materials out of the catalog and finds them by search', () => {
  changeDocument('python-ai-module-1', { status: 'Reading', favorite: true });
  open('/reading', python);
  expect(titles()).toEqual(['python-core-001']);
  expect(screen.queryByRole('region', { name: 'Continue reading' })).toBeNull();
  screen.getByRole('link', { name: /^All books ?1$/ });
  screen.getByRole('link', { name: /^French ?1$/ });
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'python' },
  });
  expect(titles()).toEqual(python.map(({ id }) => id));
  press('Clear filters');
  expect(titles()).toEqual(['python-core-001']);
  fireEvent.click(screen.getByRole('link', { name: /^Favorites ?1$/ }));
  expect(titles()).toEqual(['python-ai-module-1']);
  fireEvent.click(screen.getByRole('link', { name: /^Reading ?1$/ }));
  expect(titles()).toEqual(['python-ai-module-1']);
});

it('keeps the goal collection while searching, filtering and opening a document', () => {
  const router = open('/reading?view=grid&sort=title', python);
  fireEvent.click(screen.getByRole('link', { name: /^Goal related ?3$/ }));
  expect(router.state.location.search).toBe('?view=grid&tab=goals');
  expect(titles()).toEqual([
    'python-ai-program',
    'python-ai-module-1',
    'python-ai-module-2',
  ]);
  expect(
    screen
      .getByRole('link', { name: 'Goal related' })
      .getAttribute('aria-current'),
  ).toBe('page');
  expect(
    screen
      .getByRole('link', { name: 'Python AI Engineer' })
      .getAttribute('href'),
  ).toBe('/goals/python-ai');
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'module' },
  });
  expect(titles()).toEqual(['python-ai-module-1', 'python-ai-module-2']);
  expect(
    within(screen.getAllByRole('article')[0]!)
      .getByRole('link')
      .getAttribute('href'),
  ).toBe('/reading/python-ai-module-1?view=grid&tab=goals&q=module');
  press('Clear filters');
  expect(titles()).toHaveLength(3);
  expect(router.state.location.search).toBe('?view=grid&tab=goals');
  fireEvent.change(screen.getByRole('combobox', { name: 'Sort documents' }), {
    target: { value: 'newest' },
  });
  expect(titles()[0]).toBe('python-ai-module-2');
  fireEvent.click(screen.getByRole('link', { name: 'Library' }));
  expect(router.state.location.search).toBe('?view=grid');
  expect(titles()).toEqual(['python-core-001']);
});

it('leaves Goal related when no linked documents are visible', async () => {
  const router = open('/reading?tab=goals');
  await screen.findByRole('heading', { name: 'Reading Library' });
  expect(router.state.location.search).toBe('');
  expect(screen.queryByRole('link', { name: /^Goal related/ })).toBeNull();
  expect(titles()).toHaveLength(docs.length);
});

it('shows started books only while nothing is looked for', () => {
  changeDocument('phuket', { status: 'Reading', read: 0.4, openedAt: 5 });
  changeDocument('rain', { status: 'Completed', openedAt: 9 });
  open();
  const shelf = screen.getByRole('region', { name: 'Continue reading' });
  expect(within(shelf).getAllByRole('link')).toHaveLength(1);
  within(shelf).getByRole('link', { name: 'phuket, 40% read' });
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'journal' },
  });
  expect(titles()).toEqual(['journal']);
  expect(screen.queryByRole('region', { name: 'Continue reading' })).toBeNull();
  press('Clear filters');
  screen.getByRole('region', { name: 'Continue reading' });
});

it('reads an older address and takes a rule away by its chip', () => {
  open('/reading?level=HSK+1–2&language=zh');
  expect(titles()).toEqual(['rain']);
  press('Remove HSK 1–2');
  press('Remove Chinese');
  expect(titles()).toHaveLength(3);
});

it('saves a shelf, changes it for a while and deletes it, not its texts', () => {
  const router = open('/reading?language=fr&category=stories');
  press('Save as shelf');
  fireEvent.change(screen.getByLabelText('Name'), {
    target: { value: 'Evenings' },
  });
  press('Create shelf');
  screen.getByRole('heading', { level: 1, name: 'Evenings' });
  const saved = () =>
    readingStore.get().shelves.find(({ name }) => name === 'Evenings');
  expect(router.state.location.search).toContain('shelf=' + saved()?.id);

  press('Remove Stories');
  expect(titles()).toHaveLength(2);
  expect(saved()?.rules.category).toEqual(['stories']);
  press('Back to its rules');
  expect(titles()).toEqual(['phuket']);
  press('Remove Stories');
  press('Save to the shelf');
  expect(saved()?.rules.category).toEqual([]);

  press('Edit shelf');
  press('Delete shelf');
  expect(saved()).toBeUndefined();
  expect(titles()).toHaveLength(3);
});

it('changes a favorite without opening the text', () => {
  const router = open('/reading?favorites=1');
  screen.getByRole('heading', { name: 'No favorites yet' });
  fireEvent.click(screen.getByRole('link', { name: /^All books/ }));
  press('Favorite rain');
  expect(router.state.location.pathname).toBe('/reading');
  fireEvent.click(screen.getByRole('link', { name: /^Favorites ?1/ }));
  expect(titles()).toEqual(['rain']);
});

it('takes Ctrl+K for its search', () => {
  open();
  const quickEntry = vi.fn();
  window.addEventListener('keydown', quickEntry);
  fireEvent.keyDown(document.body, { code: 'KeyK', ctrlKey: true });
  window.removeEventListener('keydown', quickEntry);
  expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  expect(quickEntry).not.toHaveBeenCalled();
});

it('puts only a part of a long list in the page', () => {
  const many = Array.from({ length: 1000 }, (_, i) => make(`text-${i}`, {}));
  open('/reading', many);
  expect(titles().length).toBeLessThan(150);
  screen.getByText('1,000 documents');
});

it('says that the library is empty', () => {
  open('/reading', []);
  screen.getByRole('heading', { name: 'Your library is empty' });
});
