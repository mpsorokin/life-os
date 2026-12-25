import {
  MAX_GOALS,
  PERIODS,
  type TodayCard,
} from '@/entities/account/index.ts';
import type { Planner } from '@/entities/planner/index.ts';
import { fullDate } from '@/shared/lib/index.ts';
import { Icon, Segment } from '@/shared/ui/index.ts';
import { openGoals } from '../model/cards.ts';
import { editCountdown, newCountdown } from '../model/editedCountdown.ts';

const PERIOD_NAMES = PERIODS.map((days) => [days, `${days} days`] as const);

// The same list with the item one place higher
const raised = (ids: string[], id: string) => {
  const at = ids.indexOf(id);
  const others = ids.filter((other) => other !== id);
  return [...others.slice(0, at - 1), id, ...others.slice(at - 1)];
};

interface Props {
  card: TodayCard;
  planner: Planner;
  today: string;
  onChange: (change: Partial<TodayCard>) => void;
}

export default function CardSettings(props: Props) {
  const { card, planner, today, onChange } = props;
  if (card.key === 'dayline')
    return (
      <label className="form-check">
        <input
          type="checkbox"
          checked={card.next !== false}
          onChange={(event) => onChange({ next: event.target.checked })}
        />
        Name the next task next to the heading
      </label>
    );
  if (card.key === 'countdown')
    return (
      <div>
        <p className="muted">
          Today shows the pinned event, or else the nearest one. Changes to
          events are stored at once, without Save.
        </p>
        <ul className="event-list">
          {[...planner.countdowns]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((countdown) => (
              <li key={countdown.id}>
                <button type="button" onClick={() => editCountdown(countdown)}>
                  <b>{countdown.title}</b>
                  <span>
                    {[
                      fullDate(countdown.date),
                      countdown.pinned && 'pinned',
                      countdown.done && 'completed',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </button>
              </li>
            ))}
        </ul>
        <button
          type="button"
          className="add"
          onClick={() => newCountdown(today)}
        >
          <Icon name="plus" />
          Add an event
        </button>
      </div>
    );
  if (card.key === 'goals') {
    const open = openGoals(planner, today);
    // Goals that are finished or deleted free their places.
    const pinned = (card.goals ?? []).filter((id) =>
      open.some((goal) => goal.id === id),
    );
    return (
      <fieldset>
        <legend>
          Up to {MAX_GOALS} goals. None: the first ones not finished
        </legend>
        {[
          ...pinned.flatMap((id) => open.find((goal) => goal.id === id) ?? []),
          ...open.filter(({ id }) => !pinned.includes(id)),
        ].map(({ id, title }) => (
          <div className="goal-pin" key={id}>
            <label className="form-check">
              <input
                type="checkbox"
                checked={pinned.includes(id)}
                disabled={!pinned.includes(id) && pinned.length >= MAX_GOALS}
                onChange={(event) =>
                  onChange({
                    goals: event.target.checked
                      ? [...pinned, id]
                      : pinned.filter((other) => other !== id),
                  })
                }
              />
              {title}
            </label>
            {pinned.indexOf(id) > 0 && (
              <button
                type="button"
                className="icon-button"
                aria-label={`Move up: ${title}`}
                onClick={() => onChange({ goals: raised(pinned, id) })}
              >
                <Icon name="chevron-up" />
              </button>
            )}
          </div>
        ))}
      </fieldset>
    );
  }
  return (
    <Segment
      label="How far to look ahead"
      options={PERIOD_NAMES}
      value={card.days ?? 7}
      onChange={(days) => onChange({ days })}
    />
  );
}
