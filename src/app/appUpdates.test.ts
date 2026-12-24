// @vitest-environment jsdom
import { createMemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { loadNextPageInFull } from './appUpdates.ts';

it('новая версия открывается со следующей страницей и один раз', async () => {
  const router = createMemoryRouter([{ path: '/' }, { path: '/week' }]);
  const go = vi.fn();
  loadNextPageInFull(router, go);
  await router.navigate('/?day=2027-01-05'); // тот же экран, другой день
  expect(go).not.toHaveBeenCalled();
  await router.navigate('/week');
  await router.navigate('/');
  expect(go).toHaveBeenCalledExactlyOnceWith('/week');
});
