// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import DayHero from './DayHero.tsx';

const TODAY = '2026-12-29';
const hero = (day: string, done = false) => {
  const main: Task = {
    ...{ id: 'a', title: 'Report', date: day, time: null, dir: 'life', done },
    main: true,
  };
  const planner = {
    ...cleanStart(examplePlanner(TODAY), TODAY),
    tasks: [main],
  };
  render(
    <DayHero
      {...{ planner, day, today: TODAY, isCompact: true }}
      now={new Date(2026, 11, 29, 14)}
      onOpen={vi.fn<() => void>()}
    />,
  );
};
const focus = () => screen.queryByRole('button', { name: /^Start focus/ });

beforeEach(() =>
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn<() => void>(),
    removeEventListener: vi.fn<() => void>(),
  })),
);

it('offers focus for the open main task of today, beside its mark', () => {
  hero(TODAY);
  expect(focus()).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
});

it('offers none for a done task and for another day', () => {
  hero(TODAY, true);
  hero('2026-12-30');
  expect(focus()).toBeNull();
});
