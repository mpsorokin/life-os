// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { formatsStore } from '@/shared/lib/index.ts';
import { readEntry, type Plan } from './quickEntry.ts';

const today = '2026-12-29'; // Tuesday
const REPORT = 'report by fri 18:00';
const friday = { date: '2027-01-01', time: '18:00' };
const on = (date: string | null, time: string | null = null): Plan => ({
  ...{ date, time, week: null },
});
const planned = (text: string, value: Plan, before = text) =>
  readEntry(text, today, {
    plan: { value, said: readEntry(before, today).said.plan },
  });

it('keeps the deadline of the text when the plan is chosen by hand', () => {
  expect(readEntry(REPORT, today)).toMatchObject({
    target: 'Inbox',
    task: { date: null, due: friday },
  });
  const entry = planned(REPORT, on('2026-12-30'));
  expect(entry).toMatchObject({ target: 'Wednesday', isLate: false });
  expect(entry.task).toMatchObject({ date: '2026-12-30', due: friday });
});

it('warns of a plan that ends after the deadline', () => {
  expect(planned(REPORT, on('2027-01-02')).isLate).toBe(true);
  expect(planned(REPORT, on('2027-01-01', '17:30')).isLate).toBe(true);
  expect(planned(REPORT, on('2027-01-01', '16:00')).isLate).toBe(false);
  expect(planned('report', on('2027-01-02')).isLate).toBe(false);
});

it('names a day further than a week by its date', () => {
  expect(planned('call', on('2027-01-04')).target).toBe('Monday');
  expect(planned('call', on('2027-01-05')).target).toBe('5 Jan');
});

describe('what was chosen by hand', () => {
  const thursday = on('2026-12-31');
  it('stays while the rest of the text changes', () => {
    const entry = planned('call the bank wed', thursday, 'call wed');
    expect(entry.plan).toEqual(thursday);
    expect(entry.news.plan).toBeNull();
  });
  it('stays, and the new day of the text is offered beside it', () => {
    const entry = planned('call fri', thursday, 'call wed');
    expect(entry.plan).toEqual(thursday);
    expect(entry.news.plan).toEqual(on('2027-01-01'));
  });
  it('has nothing to choose if the text came to the same or says nothing', () => {
    expect(planned('call thu', thursday, 'call wed').news.plan).toBeNull();
    expect(planned('call', thursday, 'call wed').news.plan).toBeNull();
  });
  it('may be no deadline at all', () => {
    const { said } = readEntry(REPORT, today);
    const due = { value: null, said: said.due };
    expect(readEntry(REPORT, today, { due }).task).not.toHaveProperty('due');
    expect(readEntry('report by wed', today, { due }).news.due).toEqual({
      date: '2026-12-30',
      time: null,
    });
  });
});

describe('a series', () => {
  it('goes to the weekday of its new first day', () => {
    const entry = planned(
      'stand-up every mon 10:00',
      on('2026-12-31', '10:00'),
    );
    expect(entry.rule).toMatchObject({ unit: 'week', days: [4] });
    expect(entry.task.date).toBe('2026-12-31');
  });
  it('is never left without a day to start on', () => {
    const entry = planned('stand-up every mon', on(null), 'stand-up');
    expect(entry.plan).toEqual(on('2027-01-04'));
    expect(entry.news.plan).toBeNull();
  });
});

describe('with a day that ends at 3:00', () => {
  afterEach(() => formatsStore.set({ ...formatsStore.get(), dayEnds: 0 }));
  it('puts 01:00 in the plan of the evening before', () => {
    formatsStore.set({ ...formatsStore.get(), dayEnds: 180 });
    const entry = planned('call', on('2026-12-30', '01:00'));
    expect(entry.task).toMatchObject({ date: '2026-12-30', night: true });
    expect(entry.when).toContain('31 December · 01:00');
    // The deadline by hand is a date of the calendar, that of the text is an evening.
    expect(readEntry('report by fri 01:00', today).due?.date).toBe(
      '2027-01-02',
    );
    const due = { value: { date: '2027-01-01', time: '01:00' }, said: null };
    expect(readEntry('report', today, { due }).due?.date).toBe('2027-01-01');
  });
});
