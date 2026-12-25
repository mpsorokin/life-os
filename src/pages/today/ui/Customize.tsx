import { useEffect, useRef, useState } from 'react';
import { CARDS, type CardKey, type Device } from '@/entities/account/index.ts';
import { shownCountdown } from '@/entities/planner/index.ts';
import { unsavedStore } from '@/shared/lib/index.ts';
import { DragGhost, PageHead, Segment, showToast } from '@/shared/ui/index.ts';
import { useCardDrag } from '../model/useCardDrag.ts';
import { useLayoutDraft } from '../model/useLayoutDraft.ts';
import type { CardProps } from './cards/props.ts';
import EditableCard from './EditableCard.tsx';
import MoreCards from './MoreCards.tsx';
import './customize.css';

const DEVICES = [
  ['desktop', 'Computer'],
  ['phone', 'Phone'],
] as const;

interface Props {
  context: Omit<CardProps, 'card'>;
  start: Device;
  onClose: () => void;
}

// Everything here is a draft until Save. The cards show what they hold, but do
// not react: only their frames do.
export default function Customize({ context, start, onClose }: Props) {
  const page = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);

  const draft = useLayoutDraft(start, page);
  const { device, cards, changed, message } = draft;
  const [opened, setOpened] = useState<CardKey | null>(null);
  const { dragged, grab } = useCardDrag(draft.moveOver);
  const noCountdown = shownCountdown(context.planner) === null;

  const add = (key: CardKey) => {
    draft.add(key);
    // Without an event there would be nothing to see.
    if (key === 'countdown' && noCountdown) setOpened(key);
  };
  const save = () => {
    draft.save();
    onClose();
    showToast(
      unsavedStore.get().length > 0
        ? 'The changes apply only until this tab is closed'
        : 'Today is arranged',
    );
  };

  return (
    <div ref={page}>
      <PageHead
        title="Customize Today"
        titleRef={title}
        about="Drag the cards or use the arrows. The date and the day summary always stay on top. A computer and a phone have their own order."
      >
        <Segment
          label="Which screen"
          options={DEVICES}
          value={device}
          onChange={(next) => {
            draft.openDevice(next);
            setOpened(null);
          }}
        />
        <button
          type="button"
          className="btn soft"
          disabled={draft.isDefault}
          onClick={() => {
            draft.restore();
            title.current?.focus();
          }}
        >
          Restore defaults
        </button>
      </PageHead>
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
        {cards.map((card, i) => (
          <EditableCard
            key={card.key}
            context={context}
            card={card}
            index={i}
            draft={draft}
            isEmpty={card.key === 'countdown' && noCountdown}
            opened={opened === card.key}
            onOpen={setOpened}
            dragged={dragged}
            onGrab={grab}
          />
        ))}
      </ul>
      {cards.length === 0 && (
        <p className="muted">No cards: only the date and the day summary.</p>
      )}
      <MoreCards hidden={draft.hidden} onAdd={add} />
      {dragged && (
        <DragGhost
          x={dragged.x}
          y={dragged.y}
          tint="var(--accent)"
          title={CARDS[dragged.key].name}
          hint={
            dragged.place && dragged.place !== dragged.key
              ? `takes the place of ${CARDS[dragged.place as CardKey].name}`
              : 'stays here'
          }
        />
      )}
    </div>
  );
}
