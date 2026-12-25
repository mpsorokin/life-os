import {
  MAX_GOALS,
  PERIODS,
  type TodayCard,
} from '@/entities/account/index.ts';
import type { Planner } from '@/entities/planner/index.ts';
import { isDay } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import { openGoals } from '../model/cards.ts';

const PERIOD_NAMES = PERIODS.map((days) => [days, `${days} days`] as const);

interface Props {
  card: TodayCard;
  planner: Planner; // with the date from the draft
  today: string;
  onChange: (change: Partial<TodayCard>) => void;
  onDate: (interview: string | null) => void;
}

export default function CardSettings(props: Props) {
  const { card, planner, today, onChange, onDate } = props;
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
      <label>
        Interview date, empty hides the card
        <input
          type="date"
          min={today}
          value={planner.interview ?? ''}
          onChange={({ target: { value } }) =>
            onDate(isDay(value) ? value : null)
          }
        />
      </label>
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
        {open.map(({ id, title }) => (
          <label className="form-check" key={id}>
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
