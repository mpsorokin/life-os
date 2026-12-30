import { Fragment, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';
import { CARDS, type CardKey, type Device } from '@/entities/account/index.ts';
import { shownCountdown, tasksOn } from '@/entities/planner/index.ts';
import { unsavedStore, useMedia } from '@/shared/lib/index.ts';
import {
  Dialog,
  DragGhost,
  Icon,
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
  const [preview, setPreview] = useState(false);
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
    <div ref={page} className="today-editor">
      <PageHead
        title="Customize Today"
        titleRef={title}
        about="Drag cards or use the arrows. Each screen keeps its own layout."
      >
        <Segment
          label="Which screen"
          options={DEVICES}
          value={device}
          onChange={(next) => {
            if (next === device) return;
            setPreview(false);
            draft.openDevice(next);
            setOpened(null);
          }}
        />
        <Segment
          label="Look"
          options={LOOKS}
          value={isCompact ? 'compact' : 'usual'}
          onChange={(look) => draft.setCompact(look === 'compact')}
        />
      </PageHead>
      <section className="edit-bar" aria-label="Changes">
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
        <p role="status">
          {message || (names ? `${names}: not saved yet` : 'No changes yet')}
        </p>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn"
          disabled={!names}
          aria-label={names ? `Save ${names}` : undefined}
          onClick={save}
        >
          Save
        </button>
      </section>
      <section className="edit-look" aria-label="Look">
        <p className="muted">
          {!isCompact
            ? 'Full summary and task list.'
            : device === 'phone'
              ? 'Short summary and three open tasks.'
              : 'Summary beside tasks or in one line.'}
        </p>
        <button
          type="button"
          className="add"
          aria-expanded={preview}
          disabled={device !== start}
          title={
            device !== start ? 'Preview on the selected device' : undefined
          }
          onClick={() => setPreview(!preview)}
        >
          <Icon name={preview ? 'chevron-up' : 'chevron-down'} />
          Preview
        </button>
        {preview && device === start && (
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
