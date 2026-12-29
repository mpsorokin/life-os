// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { replaceAll, writeText, writtenText } from '@/shared/lib/index.ts';
import {
  canPinGoal,
  COMPACT_CARDS,
  CARDS,
  DEFAULT_TODAY,
  isCompact,
  isGoalPinned,
  moveCardTo,
  newCard,
  patchCard,
  pinGoal,
  readToday,
  setCompact,
  settleToday,
  todayStore,
  USUAL_CARDS,
} from './today.ts';

const keys = (cards: { key: string }[]) => cards.map(({ key }) => key);

describe('reading', () => {
  it('starts with the familiar cards', () => {
    expect(readToday(null)).toEqual(DEFAULT_TODAY);
    // Only when added
    for (const key of ['food', 'steps'])
      expect(keys(DEFAULT_TODAY.phone)).not.toContain(key);
    expect(readToday('x')).toEqual(DEFAULT_TODAY);
    expect(readToday({ desktop: [] })).toEqual({
      desktop: [], // everything is hidden on purpose
      phone: USUAL_CARDS,
    });
  });

  it('passes over unknown cards, copies and wrong settings', () => {
    const { phone } = readToday({
      phone: [
        { key: 'from-the-future', size: 'S' },
        { key: 'coming', size: 'XL', days: 5 },
        { key: 'coming', size: 'S' },
        { key: 'toString', size: 'S' },
        null,
        { key: 'goals', size: 'M', goals: ['a', 1, 'b', 'c', 'd'] },
        { key: 'dayline', size: 'S', next: false },
      ],
    });
    expect(phone).toEqual([
      { key: 'coming', size: 'S' },
      { key: 'goals', size: 'M', goals: ['a', 'b', 'c'] },
      { key: 'dayline', size: 'L', next: false },
    ]);
  });

  it('reads back what it stores', () => {
    const layout = {
      desktop: [{ ...newCard('deadlines'), days: 14 as const }],
      phone: DEFAULT_TODAY.phone,
    };
    expect(readToday(JSON.parse(JSON.stringify(layout)))).toEqual(layout);
  });
});

it('moves a card to the place of another one', () => {
  const cards = (['tasks', 'habits', 'focus'] as const).map(newCard);
  expect(keys(moveCardTo(cards, 'tasks', 2))).toEqual([
    'habits',
    'focus',
    'tasks',
  ]);
  expect(keys(moveCardTo(cards, 'focus', 0))).toEqual([
    'focus',
    'tasks',
    'habits',
  ]);
  expect(moveCardTo(cards, 'focus', 3)).toBe(cards);
  expect(moveCardTo(cards, 'year', 0)).toBe(cards);
});

it('changes one card only', () => {
  const cards = [newCard('tasks'), newCard('coming')];
  expect(patchCard(cards, 'coming', { days: 3 })).toEqual([
    cards[0],
    { ...cards[1], days: 3 },
  ]);
  expect(CARDS.coming.sizes).toContain('L');
});

it('pins up to three goals on both devices and adds their card', () => {
  const open = ['a', 'b', 'c', 'd'];
  const pinned = ['a', 'b', 'c'].reduce(
    (layout, id) => pinGoal(layout, id, true, open),
    DEFAULT_TODAY,
  );
  for (const cards of [pinned.desktop, pinned.phone])
    expect(cards.at(-1)).toMatchObject({
      key: 'goals',
      goals: open.slice(0, 3),
    });
  expect(canPinGoal(pinned, open)).toBe(false);
  // A goal that is completed or deleted frees its place.
  expect(canPinGoal(pinned, ['b', 'c', 'd'])).toBe(true);
  const next = pinGoal(pinned, 'b', false, open);
  expect(isGoalPinned(next, 'b')).toBe(false);
  expect(next.phone.at(-1)?.goals).toEqual(['a', 'c']);
});

describe('the compact look', () => {
  const usual = { desktop: USUAL_CARDS, phone: USUAL_CARDS };
  const back = (raw: unknown) => readToday(JSON.parse(JSON.stringify(raw)));

  it('is off in what was stored before it, and passes over a wrong value', () => {
    expect(isCompact(readToday({ phone: [] }), 'phone')).toBe(false);
    expect(readToday({ compact: 'phone' })).toEqual(usual);
    expect(readToday({ compact: ['watch'] })).toEqual(usual);
  });

  it('is kept for each screen apart, with the tasks above the day line', () => {
    const phone = back(setCompact(usual, 'phone', true));
    expect(phone).toEqual({
      desktop: USUAL_CARDS,
      phone: COMPACT_CARDS,
      compact: ['phone'],
    });
    const both = back(setCompact(phone, 'desktop', true));
    expect(isCompact(both, 'phone') && isCompact(both, 'desktop')).toBe(true);
    expect(both).toEqual(DEFAULT_TODAY);
    expect(setCompact(phone, 'phone', false)).toEqual(usual);
  });

  it('leaves an order of the user as it is, and brings no hidden card back', () => {
    const own = {
      ...usual,
      phone: [newCard('habits'), newCard('tasks')],
    };
    const compact = setCompact(own, 'phone', true);
    expect(compact.phone).toEqual(own.phone);
    expect(setCompact(compact, 'phone', false)).toEqual(own);
  });

  it('stays when a goal is pinned', () => {
    const layout = setCompact(DEFAULT_TODAY, 'phone', true);
    expect(isCompact(pinGoal(layout, 'a', true, ['a']), 'phone')).toBe(true);
  });
});

describe('the first start', () => {
  beforeEach(() => replaceAll({}));

  it('gives the compact look to a new user, and it stays', () => {
    settleToday();
    writeText('theme', '"dark"');
    settleToday();
    expect(todayStore.get()).toEqual(DEFAULT_TODAY);
    expect(writtenText('today')).toBe(JSON.stringify(DEFAULT_TODAY));
  });

  it('keeps the usual look of who was here before it', () => {
    writeText('planMoved', 'true');
    settleToday();
    expect(todayStore.get()).toEqual({
      desktop: USUAL_CARDS,
      phone: USUAL_CARDS,
    });
  });

  it('leaves a layout of the user alone', () => {
    const own = JSON.stringify({ desktop: [], phone: [newCard('focus')] });
    replaceAll({ today: own });
    settleToday();
    expect(writtenText('today')).toBe(own);
    expect(isCompact(todayStore.get(), 'phone')).toBe(false);
  });
});
