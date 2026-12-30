import { useState, type RefObject } from 'react';
import {
  CARD_KEYS,
  CARDS,
  DEFAULT_TODAY,
  DEVICES,
  isCompact,
  layoutOf,
  moveCardTo,
  newCard,
  patchCard,
  setCompact,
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
  const isChanged = (kind: Device) =>
    !isSame(layout[kind], before[kind]) ||
    isCompact(layout, kind) !== isCompact(before, kind);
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
    changed: DEVICES.filter(isChanged),
    isDefault:
      isSame(cards, DEFAULT_TODAY[device]) && isCompact(layout, device),
    isCompact: isCompact(layout, device),
    setCompact: (on: boolean) => {
      if (on === isCompact(layout, device)) return;
      const next = setCompact(layout, device, on);
      setLayout(next);
      setMessage(
        `${on ? 'Compact' : 'Usual'} look${next[device] === cards ? ', same card order' : ''}`,
      );
    },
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
      setLayout(
        setCompact(
          { ...layout, [device]: DEFAULT_TODAY[device] },
          device,
          true,
        ),
      );
      setMessage('Default layout restored');
    },
    save: () => {
      // The other list may have been changed in another tab.
      const stored = todayStore.get();
      const own = (kind: Device) => (isChanged(kind) ? layout : stored);
      todayStore.set(
        layoutOf(
          { desktop: own('desktop').desktop, phone: own('phone').phone },
          (kind) => isCompact(own(kind), kind),
        ),
      );
    },
  };
}

export type LayoutDraft = ReturnType<typeof useLayoutDraft>;
