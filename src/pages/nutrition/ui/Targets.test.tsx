// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  setTargets,
  targetsOn,
  usePlanner,
} from '@/entities/planner/index.ts';
import { addDays, fullDate, planDay } from '@/shared/lib/index.ts';
import Targets from './Targets.tsx';

const today = planDay(Date.now());
const yesterday = addDays(today, -1);
const earlier = addDays(today, -5);
const kcal = (value: number) => ({
  kcal: value,
  protein: null,
  fat: null,
  carbs: null,
});

const start = () =>
  changePlanner(() =>
    setTargets(cleanStart(examplePlanner(today), today), earlier, kcal(1800)),
  );
beforeEach(async () => {
  // The storage was emptied behind the back of the plan: the first change finds it out.
  start();
  await new Promise((resolve) => setTimeout(resolve));
  start();
  render(<Form />);
});

function Form() {
  return <Targets planner={usePlanner(today)} day={today} onClose={() => {}} />;
}
const field = () => screen.getByLabelText<HTMLInputElement>('Calories, kcal');
const from = () => screen.getByLabelText<HTMLInputElement>('From');
const type = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

it('keeps what was typed when the date changes', () => {
  type(field(), '2100');
  fireEvent.blur(field());
  type(from(), yesterday);
  expect(field().value).toBe('2100');
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(currentPlanner().foodTargets).toMatchObject({
    [earlier]: { kcal: 1800 },
    [yesterday]: { kcal: 2100 },
  });
});

it('says that Save replaces the targets of the chosen day', () => {
  type(field(), '2100');
  expect(screen.queryByRole('status')).toBeNull();
  type(from(), earlier);
  expect(screen.getByRole('status').textContent).toContain('replaces');
});

const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));

it('brings the targets of a date while nothing is typed', () => {
  expect(field().value).toBe('1800');
  type(from(), addDays(earlier, -1));
  expect(field().value).toBe('');
  press(`Edit the targets from ${fullDate(earlier)}`);
  expect(from().value).toBe(earlier);
  expect(field().value).toBe('1800');
});

it('asks before Edit takes the place of what was typed', () => {
  type(field(), '2100');
  press(`Edit the targets from ${fullDate(earlier)}`);
  press('Keep typing');
  expect([field().value, from().value]).toEqual(['2100', today]);
  press(`Edit the targets from ${fullDate(earlier)}`);
  press('Replace it');
  expect([field().value, from().value]).toEqual(['1800', earlier]);
});

it('ends the targets only with a button of its own', () => {
  type(field(), '');
  const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });
  expect(save.disabled).toBe(true);
  press('End targets');
  expect(targetsOn(currentPlanner(), yesterday).kcal).toBe(1800);
  expect(targetsOn(currentPlanner(), today).kcal).toBeNull();
});

it('says until when the targets hold', () => {
  type(from(), addDays(earlier, -3));
  expect(screen.getByText(/^Holds from/).textContent).toContain(
    `to ${fullDate(addDays(earlier, -1))}`,
  );
});
