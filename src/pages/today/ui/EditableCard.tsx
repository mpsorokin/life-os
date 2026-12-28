import type { PointerEvent } from 'react';
import {
  CARDS,
  type CardKey,
  type CardSize,
  type TodayCard,
} from '@/entities/account/index.ts';
import { Icon, IconButton, Segment } from '@/shared/ui/index.ts';
import { fitRows } from '../model/fitRows.ts';
import type { DraggedCard } from '../model/useCardDrag.ts';
import type { LayoutDraft } from '../model/useLayoutDraft.ts';
import CardSettings from './CardSettings.tsx';
import Card from './cards/Card.tsx';
import type { CardProps } from './cards/props.ts';

// Cards with something to set in CardSettings.tsx
const WITH_SETTINGS: CardKey[] = [
  'dayline',
  'coming',
  'deadlines',
  'goals',
  'countdown',
];
const SIZE_NAMES: Record<CardSize, string> = {
  S: 'Small',
  M: 'Medium',
  L: 'Large',
};

interface Props {
  context: Omit<CardProps, 'card'>;
  card: TodayCard;
  index: number;
  draft: LayoutDraft;
  isEmpty: boolean; // nothing to show in it yet
  opened: boolean; // its settings
  onOpen: (key: CardKey | null) => void;
  dragged: DraggedCard | null;
  onGrab: (event: PointerEvent, key: CardKey) => void;
}

// A card in the editor of Today: a frame with buttons around what it shows
export default function EditableCard(props: Props) {
  const { context, card, index, draft, isEmpty, opened, dragged } = props;
  const { key, size } = card;
  const { name, sizes } = CARDS[key];
  return (
    <li
      className="today-cell edit-cell"
      data-card={key}
      data-size={size}
      data-moving={dragged?.key === key || undefined}
      data-over={
        (dragged && dragged.key !== key && dragged.place === key) || undefined
      }
      ref={fitRows}
    >
      <div className="edit-tools" role="group" aria-label={name}>
        <span
          className="edit-handle"
          data-drag=""
          title="Drag"
          onPointerDown={(event) => props.onGrab(event, key)}
        >
          <Icon name="grip-vertical" />
          <b>{name}</b>
        </span>
        <IconButton
          icon="chevron-up"
          label={`Move up: ${name}`}
          data-action="up"
          disabled={index === 0}
          onClick={() => draft.step(key, -1)}
        />
        <IconButton
          icon="chevron-down"
          label={`Move down: ${name}`}
          data-action="down"
          disabled={index === draft.cards.length - 1}
          onClick={() => draft.step(key, 1)}
        />
        {WITH_SETTINGS.includes(key) && (
          <IconButton
            icon="sliders"
            label={`Settings: ${name}`}
            aria-expanded={opened}
            onClick={() => props.onOpen(opened ? null : key)}
          />
        )}
        <IconButton
          icon="x"
          label={`Hide: ${name}`}
          data-action="hide"
          onClick={() => draft.hide(key)}
        />
      </div>
      {opened && (
        <div className="edit-settings form">
          <CardSettings
            card={card}
            planner={context.planner}
            today={context.today}
            onChange={(change) => draft.patch(key, change)}
          />
        </div>
      )}
      {draft.device === 'desktop' && sizes.length > 1 && (
        <Segment
          label={`Size: ${name}`}
          options={sizes.map((s) => [s, SIZE_NAMES[s]] as const)}
          value={size}
          onChange={(next) => draft.patch(key, { size: next })}
        />
      )}
      {isEmpty ? (
        <p className="muted">
          There are no events yet. The card appears on Today once there is one.
        </p>
      ) : (
        <div className="edit-preview" inert>
          <Card {...context} card={card} />
        </div>
      )}
    </li>
  );
}
