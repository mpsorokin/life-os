// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { fileTitle, usePrintName } from './usePrintName.ts';

it('leaves out what a file name cannot have', () => {
  expect(fileTitle('The World Briefing: Romania and Thailand')).toBe(
    'The World Briefing – Romania and Thailand',
  );
  expect(fileTitle('Le journal de Lyon : un samedi ?')).toBe(
    'Le journal de Lyon – un samedi',
  );
  expect(fileTitle('Invoice 12/2026, "Acme"')).toBe('Invoice 12-2026, Acme');
});

it('names the page while it is open', () => {
  document.title = 'Planner';
  const { rerender, unmount } = renderHook(({ name }) => usePrintName(name), {
    initialProps: { name: 'Plan, May 2026' },
  });
  expect(document.title).toBe('Plan, May 2026');
  rerender({ name: 'Plan, June 2026' });
  expect(document.title).toBe('Plan, June 2026');
  unmount();
  expect(document.title).toBe('Planner');
});
