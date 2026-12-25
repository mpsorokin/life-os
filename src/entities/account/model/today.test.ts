import { describe, expect, it } from 'vitest';
import {
  CARDS,
  DEFAULT_TODAY,
  moveCardTo,
  newCard,
  patchCard,
  readToday,
} from './today.ts';

const keys = (cards: { key: string }[]) => cards.map(({ key }) => key);

describe('reading', () => {
  it('starts with the familiar cards', () => {
    expect(readToday(null)).toEqual(DEFAULT_TODAY);
    expect(readToday('x')).toEqual(DEFAULT_TODAY);
    expect(readToday({ desktop: [] })).toEqual({
      desktop: [], // everything is hidden on purpose
      phone: DEFAULT_TODAY.phone,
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
