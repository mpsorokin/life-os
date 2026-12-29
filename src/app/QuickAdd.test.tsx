// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
} from '@/entities/planner/index.ts';
import { TaskEditor } from '@/features/edit-task/index.ts';
import {
  addDays,
  dayAndMonth,
  mondayOf,
  planDay,
  weekdayName,
  weekdayOf,
} from '@/shared/lib/index.ts';
import QuickAdd from './QuickAdd.tsx';

const today = planDay(Date.now());

const start = () =>
  changePlanner(() => cleanStart(examplePlanner(today), today));
beforeEach(async () => {
  // The storage was emptied behind the back of the plan: the first change finds it out.
  start();
  await new Promise((resolve) => setTimeout(resolve));
  start();
  render(
    <>
      <QuickAdd />
      <TaskEditor />
    </>,
  );
});

const input = () => screen.getByLabelText<HTMLInputElement>('Quick add a task');
const write = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const add = (form: HTMLElement) =>
  fireEvent.click(within(form).getByRole('button', { name: 'Add' }));

it('plans a workout through the form, and keeps the text until it is saved', async () => {
  write('Gym tue 19:00');
  press('Plan as workout');
  await screen.findByRole('dialog');
  press('Close');
  expect(input().value).toBe('Gym tue 19:00');
  expect(currentPlanner().tasks).toEqual([]);

  press('Plan as workout');
  add(await screen.findByRole('dialog'));
  expect(input().value).toBe('');
  const [task, ...others] = currentPlanner().tasks;
  expect(others).toEqual([]);
  expect(task).toMatchObject({ title: 'Gym', time: '19:00', training: {} });
  expect(weekdayOf(task?.date ?? '')).toBe(2);
  expect(task).not.toHaveProperty('onSaved');
});

it('names on the button where the task will be', () => {
  write('Report by fri 18:00');
  press('Add to Inbox');
  write('Call today');
  press('Add to Today');
  write('Clean up this week');
  press('Add to this week');
  const tomorrow = addDays(today, 1);
  write('Dentist tomorrow 19:00');
  press(`Add to ${weekdayName(tomorrow)}`);
  const [report, call, clean, dentist] = currentPlanner().tasks;
  expect(report).toMatchObject({ date: null, due: { time: '18:00' } });
  expect(call).toMatchObject({ date: today });
  expect(clean).toMatchObject({ date: null, week: mondayOf(today) });
  expect(dentist).toMatchObject({ date: tomorrow, time: '19:00' });
});

it('takes the repeat along', async () => {
  write('Gym every tue 19:00');
  press('Plan as workout');
  add(await screen.findByRole('dialog'));
  expect(currentPlanner().repeats).toMatchObject([
    { rule: { unit: 'week', days: [2] }, task: { training: {} } },
  ]);
});

it('adds an ordinary task, and offers no workout for the others', () => {
  write('Gym tue 19:00');
  press('Add as a task');
  expect(currentPlanner().tasks[0]).not.toHaveProperty('training');
  write('Call tue 19:00');
  expect(screen.queryByText('Plan as workout')).toBeNull();
});

const row = (name: string) =>
  within(screen.getByRole('group', { name })).getByRole('button', {
    name: new RegExp(`^${name}`),
  });
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const set = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const inTwoDays = addDays(today, 2);

it('changes the plan under the text and leaves the deadline', () => {
  write('Report by tomorrow 18:00');
  fireEvent.click(row('Plan for'));
  set('Day', today);
  expect(row('Plan for').textContent).not.toContain('Inbox');
  press('Add to Today');
  expect(currentPlanner().tasks).toMatchObject([
    { title: 'Report', date: today, due: { date: addDays(today, 1) } },
  ]);
  expect(input().value).toBe('');
  // The next task starts anew.
  write('Milk');
  expect(row('Plan for').textContent).toContain('Inbox');
});

it('changes the deadline alone, and takes it away', () => {
  write('Report by tomorrow');
  fireEvent.click(row('Deadline'));
  set('Finish by', inTwoDays);
  set('By what time', '12:00');
  press('Add to Inbox');
  write('Letter by tomorrow');
  fireEvent.click(row('Deadline'));
  press('No deadline');
  press('Add to Inbox');
  const [report, letter] = currentPlanner().tasks;
  expect(report).toMatchObject({
    date: null,
    due: { date: inTwoDays, time: '12:00' },
  });
  expect(letter).not.toHaveProperty('due');
});

it('asks when the text says another day than the one chosen by hand', () => {
  write('Call today');
  fireEvent.click(row('Plan for'));
  set('Day', inTwoDays);
  write('Call mum tomorrow');
  const keep = screen.getByRole('button', { name: /^Keep / });
  expect(keep.textContent).toContain(dayAndMonth(inTwoDays));
  fireEvent.click(keep);
  expect(screen.queryByRole('button', { name: /^Use / })).toBeNull();
  write('Call mum today');
  const use = screen.getByRole('button', { name: /^Use / });
  expect(use.textContent).toContain(dayAndMonth(today));
  fireEvent.click(use);
  press('Add to Today');
  expect(currentPlanner().tasks).toMatchObject([
    { title: 'Call mum', date: today },
  ]);
});

it('closes the fields with the first Escape and clears the text with the second', () => {
  write('Call today');
  fireEvent.click(row('Plan for'));
  fireEvent.keyDown(field('Day'), { key: 'Escape' });
  expect(screen.queryByLabelText('Day')).toBeNull();
  expect(document.activeElement).toBe(row('Plan for'));
  expect(input().value).toBe('Call today');
  fireEvent.keyDown(row('Plan for'), { key: 'Escape' });
  expect(input().value).toBe('');
  expect(document.activeElement).toBe(input());
});

it('hands the draft over to the form, and adds one task there', async () => {
  write('Report by tomorrow 18:00');
  fireEvent.click(row('Plan for'));
  set('Day', today);
  press('More details');
  const form = await screen.findByRole('dialog');
  const inForm = (label: string) =>
    within(form).getByLabelText<HTMLInputElement>(label).value;
  expect(inForm('Day')).toBe(today);
  expect(inForm('Deadline, if any')).toBe(addDays(today, 1));
  fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }));
  expect(input().value).toBe('Report by tomorrow 18:00');
  expect(currentPlanner().tasks).toEqual([]);
  press('More details');
  add(await screen.findByRole('dialog'));
  expect(currentPlanner().tasks).toMatchObject([{ date: today }]);
  expect(input().value).toBe('');
});
