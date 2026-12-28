// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
  setWeight,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';

vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => {},
}));
const { default: StartFresh } = await import('./StartFresh.tsx');

const today = planDay(Date.now());
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const open = () =>
  render(<StartFresh planner={currentPlanner()}>Start fresh</StartFresh>);

it('removes an untouched example at once', () => {
  changePlanner(() => examplePlanner(today));
  open();
  press('Start fresh');
  expect(currentPlanner().example).toBe(false);
  expect(currentPlanner().weights).toEqual({});
});

it('says first what stays, and Cancel changes nothing', () => {
  const planner = setWeight(examplePlanner(today), today, 76.4);
  changePlanner(() => planner);
  open();
  press('Start fresh');
  expect(screen.getByText('1 measurement of the weight')).toBeTruthy();
  press('Cancel');
  expect(currentPlanner()).toBe(planner);
  press('Start fresh');
  press('Remove the example');
  expect(currentPlanner().example).toBe(false);
  expect(currentPlanner().weights).toEqual({ [today]: 76.4 });
});
