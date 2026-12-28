// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
  runningEntry,
  startEntry,
  usePlanner,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import { TimerButton } from './TimerButton.tsx';

const today = planDay(Date.now());

function Buttons() {
  const planner = usePlanner(today);
  return planner.tasks
    .filter(({ id }) => id === 'e' || id === 'o')
    .map((task) => <TimerButton key={task.id} planner={planner} task={task} />);
}

it('names a switch, and says how long the other entry was', () => {
  changePlanner(() =>
    startEntry(
      examplePlanner(today),
      { id: 'own', project: null, note: 'Reading', task: undefined },
      Date.now() - 35 * 60_000,
    ),
  );
  render(
    <>
      <Buttons />
      <Toast />
    </>,
  );
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Switch the timer: Pick up a parcel, “Reading” stops',
    }),
  );
  expect(runningEntry(currentPlanner())?.task).toBe('e');
  expect(document.body.textContent).toContain('“Reading” stopped at 35 min');
  expect(
    screen.getByRole('button', { name: 'Stop the timer: Pick up a parcel' }),
  ).toBeTruthy();
});
