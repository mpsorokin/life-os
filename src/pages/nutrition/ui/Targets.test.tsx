// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  setTargets,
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

beforeAll(() => {
  // What jsdom may not have
  if (!('showModal' in HTMLDialogElement.prototype))
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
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

it('brings the targets of a date while nothing is typed, and on Edit', () => {
  expect(field().value).toBe('1800');
  type(from(), addDays(earlier, -1));
  expect(field().value).toBe('');
  type(field(), '2100');
  fireEvent.click(
    screen.getByRole('button', {
      name: `Edit the targets from ${fullDate(earlier)}`,
    }),
  );
  expect(from().value).toBe(earlier);
  expect(field().value).toBe('1800');
});
