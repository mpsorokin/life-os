// @vitest-environment jsdom
import { createMemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { loadNextPageInFull } from './appUpdates.ts';

it('the new version opens with the next page, and only once', async () => {
  const router = createMemoryRouter([{ path: '/' }, { path: '/planner' }]);
  const go = vi.fn();
  loadNextPageInFull(router, go);
  await router.navigate('/?day=2027-01-05'); // same screen, another day
  expect(go).not.toHaveBeenCalled();
  await router.navigate('/planner');
  await router.navigate('/');
  expect(go).toHaveBeenCalledExactlyOnceWith('/planner');
});
