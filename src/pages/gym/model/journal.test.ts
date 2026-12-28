import { expect, it } from 'vitest';
import { examplePlanner, itemOf, journalOf } from '@/entities/planner/index.ts';
import { trainingStats } from './dashboard.ts';
import { chartJournal, readJournal, ROWS, sizeLabel } from './journal.ts';

const TODAY = '2026-12-24';
const EXERCISES = [
  { id: 'dips', name: 'Dips' },
  { id: 'own:row', name: 'Barbell row' }, // another name now than in the past
];
const read = (address: string) =>
  readJournal(new URLSearchParams(address), EXERCISES, TODAY);

it('reads the filters and the number of rows from the address', () => {
  expect(read('name=legs&exercise=dips&days=30&rows=12')).toEqual({
    name: 'legs',
    exercise: 'dips',
    days: '30',
    from: '2026-11-25',
    to: null,
    rows: 12,
    isFiltered: true,
  });
});

it('finds an exercise by its id, and by the name in an older address', () => {
  expect(read('exercise=own:row').exercise).toBe('own:row');
  expect(read('exercise=Dips').exercise).toBe('dips');
  expect(read('exercise=barbell+Row').exercise).toBe('own:row');
});

it('takes what it does not know for no filter', () => {
  expect(read('name=+&exercise=Rowing&days=7&rows=-3')).toEqual({
    name: ' ',
    exercise: '',
    days: '',
    from: null,
    to: null,
    rows: ROWS,
    isFiltered: false,
  });
});

it('shows the workouts that the chart has counted', () => {
  const planner = examplePlanner(TODAY);
  const dates = { from: '2026-12-01', to: '2026-12-07' };
  const address = chartJournal(
    `range=custom&from=${dates.from}&to=${dates.to}&chart=sets&name=legs&rows=12`,
  );
  const query = read(address);
  expect(query).toMatchObject({ ...dates, name: '', isFiltered: true });
  expect(address).toContain('chart=sets'); // the chart stays as it was
  const found = journalOf(planner, query);
  expect(found).toHaveLength(3);
  expect(trainingStats(planner, dates).totals.workouts).toBe(3);
});

it('counts only the sets that were done', () => {
  const workout = {
    id: 'w',
    date: TODAY,
    name: 'Legs',
    done: false,
    items: [
      itemOf('Squats', 'Squats', [20, null, 15]),
      itemOf('Plank', 'Plank', [null]),
    ],
  };
  expect(sizeLabel(workout)).toBe('2 exercises, 2 sets');
  expect(sizeLabel({ ...workout, minutes: 75 })).toBe(
    '2 exercises, 2 sets, 1 h 15 min',
  );
});
