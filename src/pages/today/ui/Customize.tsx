import { useEffect, useRef, useState } from 'react';
import {
  CARD_KEYS,
  CARDS,
  DEFAULT_TODAY,
  moveCardTo,
  newCard,
  patchCard,
  todayStore,
  type CardKey,
  type CardSize,
  type Device,
  type TodayCard,
} from '@/entities/account/index.ts';
import { changePlanner } from '@/entities/planner/index.ts';
import { unsavedStore } from '@/shared/lib/index.ts';
import { DragGhost, Icon, Segment, showToast } from '@/shared/ui/index.ts';
import { fitRows } from '../model/fitRows.ts';
import { useCardDrag } from '../model/useCardDrag.ts';
import CardSettings from './CardSettings.tsx';
import Card from './cards/Card.tsx';
import type { CardProps } from './cards/props.ts';
import './customize.css';

// Cards with something to set in CardSettings.tsx
const WITH_SETTINGS: CardKey[] = [
  'dayline',
  'coming',
  'deadlines',
  'goals',
  'countdown',
];
const DEVICES = [
  ['desktop', 'Computer'],
  ['phone', 'Phone'],
] as const;
const SIZE_NAMES: Record<CardSize, string> = {
  S: 'Small',
  M: 'Medium',
  L: 'Large',
};

const isSame = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

interface Props {
  context: Omit<CardProps, 'card'>;
  start: Device;
  onClose: () => void;
}

// Everything here is a draft until Save. The cards show what they hold, but do
// not react: only their frames do.
export default function Customize({ context, start, onClose }: Props) {
  const saved = context.planner.interview;
  const [before] = useState(() => ({
    layout: todayStore.get(),
    interview: saved,
  }));
  const [layout, setLayout] = useState(before.layout);
  const [interview, setInterview] = useState(before.interview);
  const [device, setDevice] = useState(start);
  const [opened, setOpened] = useState<CardKey | null>(null);
  const [message, setMessage] = useState('');
  const page = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);

  // The pressed button may be gone after a change, or stand elsewhere.
  const focusNext = useRef<string[]>([]);
  useEffect(() => {
    const [target] = focusNext.current.flatMap(
      (selector) => page.current?.querySelector<HTMLElement>(selector) ?? [],
    );
    focusNext.current = [];
    target?.focus();
  });
  const buttonOf = (key: CardKey, action: string) =>
    `[data-card='${key}'] [data-action='${action}']:not(:disabled)`;

  const cards = layout[device];
  const hidden = CARD_KEYS.filter((key) => !cards.some((c) => c.key === key));
  const planner = { ...context.planner, interview };
  const changed = !isSame({ layout, interview }, before);

  const setCards = (next: TodayCard[]) =>
    setLayout({ ...layout, [device]: next });
  const move = (key: CardKey, to: number) => {
    setCards(moveCardTo(cards, key, to));
    setMessage(`${CARDS[key].name}: place ${to + 1} of ${cards.length}`);
  };
  const { dragged, grab } = useCardDrag((key, over) =>
    move(
      key,
      cards.findIndex((card) => card.key === over),
    ),
  );
  const step = (key: CardKey, by: -1 | 1) => {
    move(key, cards.findIndex((card) => card.key === key) + by);
    focusNext.current = [
      buttonOf(key, by < 0 ? 'up' : 'down'),
      buttonOf(key, by < 0 ? 'down' : 'up'),
    ];
  };
  const hide = (key: CardKey) => {
    const at = cards.findIndex((card) => card.key === key);
    const neighbour = cards[at + 1] ?? cards[at - 1];
    setCards(cards.filter((card) => card.key !== key));
    setMessage(`${CARDS[key].name}: hidden, the entries stay`);
    focusNext.current = [
      ...(neighbour ? [buttonOf(neighbour.key, 'hide')] : []),
      '[data-add]',
    ];
  };
  const add = (key: CardKey) => {
    setCards([...cards, newCard(key)]);
    setMessage(`${CARDS[key].name}: added at the end`);
    // Without a date there would be nothing to see.
    if (key === 'countdown' && !interview) setOpened(key);
    focusNext.current = [buttonOf(key, 'up'), buttonOf(key, 'hide')];
  };

  const save = () => {
    // The other list may have been changed in another tab.
    const own = (kind: Device) =>
      isSame(layout[kind], before.layout[kind])
        ? todayStore.get()[kind]
        : layout[kind];
    todayStore.set({ desktop: own('desktop'), phone: own('phone') });
    if (interview !== before.interview)
      changePlanner((p) => ({ ...p, interview }));
    onClose();
    showToast(
      unsavedStore.get().length > 0
        ? 'The changes apply only until this tab is closed'
        : 'Today is arranged',
    );
  };

  return (
    <div ref={page}>
      <div className="page-head">
        <div>
          <h1 ref={title} tabIndex={-1}>
            Customize Today
          </h1>
          <p className="muted">
            Drag the cards or use the arrows. The date and the day summary
            always stay on top. A computer and a phone have their own order.
          </p>
        </div>
        <div className="head-actions">
          <Segment
            label="Which screen"
            options={DEVICES}
            value={device}
            onChange={(next) => {
              setDevice(next);
              setOpened(null);
              setMessage('');
            }}
          />
          <button
            type="button"
            className="btn soft"
            disabled={isSame(cards, DEFAULT_TODAY[device])}
            onClick={() => {
              setCards(DEFAULT_TODAY[device]);
              setMessage('The usual cards are back, the entries stay');
              title.current?.focus();
            }}
          >
            Restore defaults
          </button>
        </div>
      </div>
      <section className="edit-bar" aria-label="Changes">
        <p role="status">
          {message || (changed ? 'Not saved yet' : 'No changes yet')}
        </p>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn"
          disabled={!changed}
          onClick={save}
        >
          Save
        </button>
      </section>
      {/* Another list: the cells are measured anew */}
      <ul className="today-cards" data-device={device} key={device}>
        {cards.map((card, i) => {
          const { key, size } = card;
          const { name, sizes } = CARDS[key];
          const isEmpty = key === 'countdown' && !interview;
          return (
            <li
              key={key}
              className="today-cell edit-cell"
              data-card={key}
              data-size={size}
              data-moving={dragged?.key === key || undefined}
              data-over={
                (dragged && dragged.key !== key && dragged.over === key) ||
                undefined
              }
              ref={fitRows}
            >
              <div className="edit-tools" role="group" aria-label={name}>
                <span
                  className="edit-handle"
                  data-drag=""
                  title="Drag"
                  onPointerDown={(event) => grab(event, key)}
                >
                  <Icon name="grip-vertical" />
                  <b>{name}</b>
                </span>
                <button
                  type="button"
                  className="icon-button"
                  data-action="up"
                  aria-label={`Move up: ${name}`}
                  disabled={i === 0}
                  onClick={() => step(key, -1)}
                >
                  <Icon name="chevron-up" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  data-action="down"
                  aria-label={`Move down: ${name}`}
                  disabled={i === cards.length - 1}
                  onClick={() => step(key, 1)}
                >
                  <Icon name="chevron-down" />
                </button>
                {WITH_SETTINGS.includes(key) && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Settings: ${name}`}
                    aria-expanded={opened === key}
                    onClick={() => setOpened(opened === key ? null : key)}
                  >
                    <Icon name="sliders" />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-button"
                  data-action="hide"
                  aria-label={`Hide: ${name}`}
                  onClick={() => hide(key)}
                >
                  <Icon name="x" />
                </button>
              </div>
              {opened === key && (
                <div className="edit-settings form">
                  <CardSettings
                    card={card}
                    planner={planner}
                    today={context.today}
                    onChange={(change) =>
                      setCards(patchCard(cards, key, change))
                    }
                    onDate={setInterview}
                  />
                </div>
              )}
              {device === 'desktop' && sizes.length > 1 && (
                <Segment
                  label={`Size: ${name}`}
                  options={sizes.map((s) => [s, SIZE_NAMES[s]] as const)}
                  value={size}
                  onChange={(next) =>
                    setCards(patchCard(cards, key, { size: next }))
                  }
                />
              )}
              {isEmpty ? (
                <p className="muted">
                  There is no date yet. The card appears on Today once it has
                  one.
                </p>
              ) : (
                <div className="edit-preview" inert>
                  <Card {...context} planner={planner} card={card} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {cards.length === 0 && (
        <p className="muted">No cards: only the date and the day summary.</p>
      )}
      <section className="card edit-more" aria-label="More cards">
        <h2>More cards</h2>
        {hidden.length === 0 && <p className="muted">All cards are shown.</p>}
        <ul>
          {hidden.map((key) => (
            <li key={key}>
              <p>
                <b>{CARDS[key].name}</b>
                <span>{CARDS[key].about}</span>
              </p>
              <button
                type="button"
                className="btn soft"
                data-add=""
                aria-label={`Add: ${CARDS[key].name}`}
                onClick={() => add(key)}
              >
                Add
              </button>
            </li>
          ))}
        </ul>
      </section>
      {dragged && (
        <DragGhost
          x={dragged.x}
          y={dragged.y}
          tint="var(--accent)"
          title={CARDS[dragged.key].name}
          hint={
            dragged.over && dragged.over !== dragged.key
              ? `takes the place of ${CARDS[dragged.over as CardKey].name}`
              : 'stays here'
          }
        />
      )}
    </div>
  );
}
