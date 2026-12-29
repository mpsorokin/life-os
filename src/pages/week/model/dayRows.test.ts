import { afterEach, expect, it } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  type CalendarEvent,
  type Task,
} from '@/entities/planner/index.ts';
import { formatsStore } from '@/shared/lib/index.ts';
import { dayRows } from './dayRows.ts';

const day = '2026-12-31'; // the next date is in another year
const task = (title: string, time: string | null, more?: Partial<Task>) => ({
  ...{ id: title, title, date: day, time, done: false },
  ...{ dir: 'life' as const, ...more },
});
const event = (
  title: string,
  date: string,
  time: string,
  end: CalendarEvent['end'] = null,
): CalendarEvent => ({
  ...{ id: title, title, date, time, end, dir: 'life' },
  kind: end ? 'event' : 'reminder',
});
const titles = (tasks: Task[], events: CalendarEvent[] = []) => {
  const planner = { ...cleanStart(examplePlanner(day), day), events };
  const { timed, untimed } = dayRows(planner, day, tasks);
  return [timed.map(({ title }) => title), untimed.map(({ title }) => title)];
};

const formats = formatsStore.get();
afterEach(() => formatsStore.set(formats));

it('puts events among the tasks by their start, and what has no time apart', () => {
  expect(
    titles(
      [
        task('Parcel', null),
        task('Workout', '19:00'),
        task('Review', '09:00', { done: true }),
      ],
      [
        event('Evening', day, '21:00', { date: day, time: '22:30' }),
        event('Lunch', day, '13:00'),
      ],
    ),
  ).toEqual([['Review', 'Lunch', 'Workout', 'Evening'], ['Parcel']]);
});

it('keeps one order for the same start: the event, then tasks by title', () => {
  expect(
    titles(
      [task('B', '10:00'), task('A', '10:00')],
      [event('Meeting', day, '10:00')],
    ),
  ).toEqual([['Meeting', 'A', 'B'], []]);
});

it('ends the day after midnight, and starts it with what goes on from before', () => {
  formatsStore.set({ ...formats, dayEnds: 180 });
  expect(
    titles(
      [task('Late task', '01:30', { night: true }), task('Dinner', '20:00')],
      [
        event('Taxi', '2027-01-01', '01:00'),
        event('Trip', '2026-12-30', '22:00', { date: day, time: '08:00' }),
      ],
    ),
  ).toEqual([['Trip', 'Dinner', 'Taxi', 'Late task'], []]);
});
