import { useState, type RefObject } from 'react';
import {
  CARD_KEYS,
  CARDS,
  DEFAULT_TODAY,
  moveCardTo,
  newCard,
  patchCard,
  todayStore,
  type CardKey,
  type Device,
  type TodayCard,
} from '@/entities/account/index.ts';
import { isSame, useFocusNext } from '@/shared/lib/index.ts';

const buttonOf = (key: CardKey, action: string) =>
  `[data-card='${key}'] [data-action='${action}']:not(:disabled)`;

// The arrangement of Today while it is edited: nothing is stored until save().
// Each change says in words what has happened and where the focus goes.
export function useLayoutDraft(
  start: Device,
  page: RefObject<HTMLElement | null>,
) {
  const [before] = useState(() => todayStore.get());
  const [layout, setLayout] = useState(before);
  const [device, setDevice] = useState(start);
  const [message, setMessage] = useState('');
  const focusNext = useFocusNext(page);

  const cards = layout[device];
  const indexOf = (key: string) => cards.findIndex((card) => card.key === key);
  const setCards = (next: TodayCard[]) =>
    setLayout({ ...layout, [device]: next });

  const move = (key: CardKey, to: number) => {
    setCards(moveCardTo(cards, key, to));
    setMessage(`${CARDS[key].name}: place ${to + 1} of ${cards.length}`);
  };

  return {
    device,
    cards,
    hidden: CARD_KEYS.filter((key) => indexOf(key) < 0),
    message,
    // The screens that differ from what is stored
    changed: (['desktop', 'phone'] as const).filter(
      (kind) => !isSame(layout[kind], before[kind]),
    ),
    isDefault: isSame(cards, DEFAULT_TODAY[device]),
    openDevice: (next: Device) => {
      setDevice(next);
      setMessage('');
    },
    moveOver: (key: CardKey, over: string) => move(key, indexOf(over)),
    step: (key: CardKey, by: -1 | 1) => {
      move(key, indexOf(key) + by);
      focusNext(
        buttonOf(key, by < 0 ? 'up' : 'down'),
        buttonOf(key, by < 0 ? 'down' : 'up'),
      );
    },
    hide: (key: CardKey) => {
      const at = indexOf(key);
      const neighbour = cards[at + 1] ?? cards[at - 1];
      setCards(cards.filter((card) => card.key !== key));
      setMessage(`${CARDS[key].name}: hidden, the entries stay`);
      focusNext(
        ...(neighbour ? [buttonOf(neighbour.key, 'hide')] : []),
        '[data-add]',
      );
    },
    add: (key: CardKey) => {
      setCards([...cards, newCard(key)]);
      setMessage(`${CARDS[key].name}: added at the end`);
      focusNext(buttonOf(key, 'up'), buttonOf(key, 'hide'));
    },
    patch: (key: CardKey, change: Partial<TodayCard>) =>
      setCards(patchCard(cards, key, change)),
    restore: () => {
      setCards(DEFAULT_TODAY[device]);
      setMessage('The usual cards are back, the entries stay');
    },
    save: () => {
      // The other list may have been changed in another tab.
      const own = (kind: Device) =>
        isSame(layout[kind], before[kind])
          ? todayStore.get()[kind]
          : layout[kind];
      todayStore.set({ desktop: own('desktop'), phone: own('phone') });
    },
  };
}

export type LayoutDraft = ReturnType<typeof useLayoutDraft>;
