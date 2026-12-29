import { Fragment, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';
import { CARDS, type CardKey, type Device } from '@/entities/account/index.ts';
import { shownCountdown, tasksOn } from '@/entities/planner/index.ts';
import { unsavedStore, useMedia } from '@/shared/lib/index.ts';
import {
  Dialog,
  DragGhost,
  PageHead,
  Segment,
  showToast,
} from '@/shared/ui/index.ts';
import { isSummaryBeside, tasksInSight, WIDE } from '../model/compact.ts';
import { fitRows } from '../model/fitRows.ts';
import { useCardDrag } from '../model/useCardDrag.ts';
import { useLayoutDraft } from '../model/useLayoutDraft.ts';
import type { CardProps } from './cards/props.ts';
import DaySummary from './DaySummary.tsx';
import EditableCard from './EditableCard.tsx';
import MoreCards from './MoreCards.tsx';
import TodayTop from './TodayTop.tsx';
import './customize.css';

const DEVICES = [
  ['desktop', 'Computer'],
  ['phone', 'Phone'],
] as const;
const LOOKS = [
  ['usual', 'Usual'],
  ['compact', 'Compact'],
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
  const { device, cards, message, isCompact } = draft;
  const isWide = useMedia(WIDE);
  const { planner, day, today, now } = context;
  const isBeside =
    isCompact && device === 'desktop' && isSummaryBeside(cards, isWide);
  const names = DEVICES.filter(([kind]) => draft.changed.includes(kind))
    .map(([, name]) => name)
    .join(' and ');
  // Any way out asks first while something is not saved, Cancel and Back included.
  const isSaved = useRef(false);
  const blocker = useBlocker(() => names !== '' && !isSaved.current);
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
    isSaved.current = true;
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
          options={DEVICES.map(
            ([kind, name]) =>
              [
                kind,
                draft.changed.includes(kind) ? `${name}, changed` : name,
              ] as const,
          )}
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
          {message || (names ? `${names}: not saved yet` : 'No changes yet')}
        </p>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn" disabled={!names} onClick={save}>
          {names ? `Save ${names}` : 'Save'}
        </button>
      </section>
      <section className="card edit-look" aria-label="Look">
        <Segment
          label="Look"
          options={LOOKS}
          value={isCompact ? 'compact' : 'usual'}
          onChange={(look) => draft.setCompact(look === 'compact')}
        />
        <p className="muted">
          {!isCompact
            ? 'The compact look has a lower date and a shorter summary, so the tasks are seen without scrolling.'
            : device === 'phone'
              ? 'The summary is one line that opens, and Tasks shows the first three.'
              : 'The summary stands next to Tasks while that card is the first one and small, or else in one line under the date.'}
        </p>
        {/* The other screen has another width, so it is not shown here. */}
        {device === start && (
          <div className="edit-top" inert>
            <TodayTop
              {...context}
              isCompact={isCompact}
              isBeside={isBeside}
              inSight={
                isCompact ? tasksInSight(cards, tasksOn(planner, day), now) : []
              }
            />
          </div>
        )}
      </section>
      {/* Another list: the cells are measured anew */}
      <ul
        className="today-cards"
        data-device={device}
        data-compact={isCompact || undefined}
        key={device}
      >
        {cards.map((card, i) => (
          <Fragment key={card.key}>
            <EditableCard
              context={{
                ...context,
                isCompact,
              }}
              card={card}
              index={i}
              draft={draft}
              isEmpty={card.key === 'countdown' && noCountdown}
              opened={opened === card.key}
              onOpen={setOpened}
              dragged={dragged}
              onGrab={grab}
            />
            {i === 0 && isBeside && (
              <li className="today-cell edit-beside" ref={fitRows} inert>
                <DaySummary planner={planner} day={day} today={today} />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      {cards.length === 0 && (
        <p className="muted">No cards: only the date and the day summary.</p>
      )}
      <MoreCards hidden={draft.hidden} onAdd={add} />
      {blocker.state === 'blocked' && (
        <Dialog title="Leave without saving?" onClose={() => blocker.reset()}>
          <div className="leave">
            <p>
              The new order of the cards is not saved: {names}. Events of the
              countdown are stored already and stay.
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => blocker.reset()}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="btn soft"
                onClick={() => blocker.proceed()}
              >
                Leave without saving
              </button>
            </div>
          </div>
        </Dialog>
      )}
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
