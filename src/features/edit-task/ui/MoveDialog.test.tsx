// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  findTask,
  type Planner,
  type Repeat,
  type Task,
} from '@/entities/planner/index.ts';
import { editedTask, movedTask } from '../model.ts';
import { MoveTask } from './MoveTask.tsx';
import { TaskEditor } from './TaskEditor.tsx';

const today = '2026-12-24'; // Thursday
const task: Task = {
  ...{ id: 'call', title: 'Call', date: today, time: null },
  ...{ dir: 'life', done: false, minutes: 60 },
};
const repeat: Repeat = {
  ...{ id: 'run', rule: { unit: 'day', every: 1 }, start: '2026-12-20' },
  ...{ until: null, skip: [], weekly: false },
  task: { title: 'Run', time: null, dir: 'gym' },
};
// Before the imports: the clock of the app reads the time as soon as it is loaded, and
// on a slow machine the first test could still see the real day.
const now = vi.hoisted(() => {
  const start = new Date(2026, 11, 24, 9, 0);
  vi.useFakeTimers({ toFake: ['Date'], now: start });
  return start;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now });
  act(() => {
    movedTask.set(null);
    editedTask.set(null);
  });
});
const open = async (id: string, parts: Partial<Planner>) => {
  const start = () =>
    changePlanner(() => ({
      ...cleanStart(examplePlanner(today), today),
      ...parts,
    }));
  // The storage was emptied behind the back of the plan: the first change finds it out.
  start();
  await new Promise((resolve) => setTimeout(resolve));
  start();
  render(
    <>
      <MoveTask />
      <TaskEditor />
    </>,
  );
  act(() => {
    movedTask.set({ id });
  });
  await screen.findByRole('dialog');
};
const options = () => within(screen.getByRole('list', { name: 'Move to' }));
const stored = (id: string) => findTask(currentPlanner(), id);
const dialog = () => screen.queryByRole('dialog');

it('moves one task to the place that was offered', async () => {
  await open('call', { tasks: [task] });
  fireEvent.click(options().getByRole('button', { name: /^Tomorrow morning/ }));
  expect(stored('call')).toMatchObject({
    date: '2026-12-25',
    time: expect.stringMatching(/^\d\d:\d\d$/) as string,
  });
  expect(dialog()).toBeNull();
});

it('changes nothing when the window was taken meanwhile', async () => {
  await open('call', { tasks: [task] });
  const button = options().getByRole('button', { name: /^Tomorrow morning/ });
  // The screen has not been drawn anew yet, as with a change of another tab.
  const busy = { ...task, id: 'busy', date: '2026-12-25', minutes: 24 * 60 };
  act(() => {
    changePlanner((p) => ({
      ...p,
      tasks: [...p.tasks, { ...busy, time: '00:00' }],
    }));
    fireEvent.click(button);
  });
  expect(screen.getByRole('alert').textContent).toContain(
    'nothing was changed',
  );
  expect(stored('call')).toEqual(task);
});

it('takes a day by hand, but not one that has passed', async () => {
  await open('call', { tasks: [task] });
  const pick = (value: string) =>
    fireEvent.change(
      screen.getByLabelText('Another day', { selector: 'input' }),
      {
        target: { value },
      },
    );
  pick('2026-12-01');
  expect(screen.getByRole('alert').textContent).toBe('This day has passed.');
  pick('2026-12-30');
  fireEvent.click(screen.getByRole('button', { name: /no hour/ }));
  expect(stored('call')).toMatchObject({ date: '2026-12-30', time: null });
});

it('shows what a move of a series changes before it is made', async () => {
  await open('run@2026-12-24', { tasks: [], repeats: [repeat] });
  fireEvent.click(screen.getByRole('button', { name: 'This and later' }));
  expect(options().queryByRole('button', { name: /^Someday/ })).toBeNull();
  fireEvent.change(
    screen.getByLabelText('Another day', { selector: 'input' }),
    {
      target: { value: '2026-12-26' },
    },
  );
  fireEvent.click(screen.getByRole('button', { name: /no hour/ }));
  expect(currentPlanner().repeats).toEqual([repeat]);
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(currentPlanner().repeats).toEqual([repeat]);
});

it('moves the series from this repeat on and keeps the ones before', async () => {
  await open('run@2026-12-24', { tasks: [], repeats: [repeat] });
  fireEvent.click(screen.getByRole('button', { name: 'This and later' }));
  fireEvent.change(
    screen.getByLabelText('Another day', { selector: 'input' }),
    {
      target: { value: '2026-12-26' },
    },
  );
  fireEvent.click(screen.getByRole('button', { name: /no hour/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Move the series' }));
  const [before, after] = currentPlanner().repeats;
  expect(before).toMatchObject({ start: '2026-12-20', until: '2026-12-23' });
  expect(after).toMatchObject({ start: '2026-12-26', until: null });
  expect(dialog()).toBeNull();
});

describe('Choose date & time', () => {
  const inInbox: Task = {
    ...{ id: 'form', title: 'Form', date: null, time: null, dir: 'front' },
    ...{
      done: false,
      project: 'cafe',
      due: { date: '2027-01-01', time: '18:00' },
    },
  };
  const field = (label: string) =>
    screen.getByLabelText<HTMLInputElement>(label, {
      selector: 'input, select',
    });
  const set = (label: string, value: string) =>
    fireEvent.change(field(label), { target: { value } });
  const press = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }));
  const toForm = async () => {
    press('Choose date & time');
    await screen.findByLabelText('What to do');
  };

  it('takes the day and the length along, and stores nothing before Save', async () => {
    await open('form', { tasks: [inInbox] });
    set('How long it takes', '30');
    set('Another day', '2026-12-31');
    await toForm();
    expect(field('Day').value).toBe('2026-12-31');
    expect(field('How long it takes').value).toBe('30');
    expect(field('Deadline, if any').value).toBe('2027-01-01');
    // The way back would lose what was chosen.
    expect(screen.queryByText('Find another time')).toBeNull();
    press('Cancel');
    expect(dialog()).toBeNull();
    expect(currentPlanner().tasks).toEqual([inInbox]);
  });

  it('moves the task once and keeps its project and deadline', async () => {
    await open('form', { tasks: [inInbox] });
    set('How long it takes', '30');
    set('Another day', '2026-12-31');
    await toForm();
    press('Save');
    expect(currentPlanner().tasks).toHaveLength(1);
    const saved = stored('form');
    expect(saved).toMatchObject({
      ...inInbox,
      date: '2026-12-31',
      minutes: 30,
    });
    expect(saved).not.toHaveProperty('isMoving');
  });

  it('opens on today without an estimate if nothing was chosen, or a past day', async () => {
    await open('form', { tasks: [inInbox] });
    set('Another day', '2026-12-01');
    await toForm();
    expect(field('Day').value).toBe(today);
    expect(field('How long it takes').value).toBe('');
  });

  it('moves one repeat and leaves the others', async () => {
    await open('run@2026-12-24', { tasks: [], repeats: [repeat] });
    set('Another day', '2026-12-26');
    await toForm();
    expect(field('Day').value).toBe('2026-12-26');
    press('Save');
    const [series, ...others] = currentPlanner().repeats;
    expect(others).toEqual([]);
    expect(series).toMatchObject({
      rule: repeat.rule,
      start: repeat.start,
      until: null,
    });
    expect(stored('run@2026-12-24')).toMatchObject({ date: '2026-12-26' });
    expect(stored('run@2026-12-25')).toMatchObject({ date: '2026-12-25' });
  });
});
