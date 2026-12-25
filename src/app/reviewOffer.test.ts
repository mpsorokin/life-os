// @vitest-environment jsdom
import { expect, it } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  finishReview,
  startReview,
  type Planner,
} from '@/entities/planner/index.ts';
import { offerFor } from './reviewOffer.ts';

const SUNDAY = '2027-01-17';
const MONDAY = '2027-01-18';
const WEEK = '2027-01-11';
const EVENING = 18 * 60;
const example = examplePlanner(SUNDAY);
const empty: Planner = { ...cleanStart(example, WEEK), habits: [] };
const planner: Planner = {
  ...empty,
  tasks: [
    {
      id: 'own-task',
      title: 'Own',
      date: '2027-01-12',
      time: null,
      dir: 'life',
      done: false,
    },
  ],
};
const none = { later: null, skipped: null };

it('offers the same week on Sunday evening and on Monday', () => {
  expect(offerFor(planner, none, SUNDAY, EVENING - 1)).toBeNull();
  expect(offerFor(planner, none, SUNDAY, EVENING)?.monday).toBe(WEEK);
  expect(offerFor(planner, none, MONDAY, 0)?.monday).toBe(WEEK);
});

it('waits for the next day after “later” and goes away after “skip”', () => {
  const later = { ...none, later: SUNDAY };
  expect(offerFor(planner, later, SUNDAY, EVENING)).toBeNull();
  expect(offerFor(planner, later, MONDAY, 0)).not.toBeNull();
  expect(offerFor(planner, { ...none, skipped: WEEK }, MONDAY, 0)).toBeNull();
});

it('goes on with a draft and stops once the review is finished', () => {
  const at = new Date(2027, 0, 18, 9).getTime();
  const draft = startReview(planner, null, WEEK, at);
  expect(offerFor(draft, none, MONDAY, 0)?.review?.id).toBe(WEEK);
  expect(offerFor(finishReview(draft, WEEK, at), none, MONDAY, 0)).toBeNull();
});

it('says nothing about the example or a week with nothing in it', () => {
  expect(offerFor(example, none, SUNDAY, EVENING)).toBeNull();
  expect(offerFor(empty, none, MONDAY, 0)).toBeNull();
});
