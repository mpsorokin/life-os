import { useState } from 'react';
import { addDays, dayAndMonthShort, isDay } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  day: string;
  today: string;
  onDay: (day: string) => void;
}

// The day of the page in one pill: a step back or forward, today by a press on the
// name, any day up to today by the calendar
export default function DaySwitch({ day, today, onDay }: Props) {
  // A date that is not finished or is ahead stays in its field until it is left.
  const [typed, setTyped] = useState<string | null>(null);
  const name = dayAndMonthShort(day);
  return (
    <div className="segment food-day">
      <button
        type="button"
        aria-label="Previous day"
        onClick={() => onDay(addDays(day, -1))}
      >
        <Icon name="chevron-left" />
      </button>
      <button
        type="button"
        title={day === today ? undefined : 'Back to today'}
        onClick={() => onDay(today)}
      >
        {day === today ? `Today, ${name}` : name}
      </button>
      <span className="food-date">
        <Icon name="calendar" />
        <input
          type="date"
          aria-label="Day of the journal"
          max={today}
          value={typed ?? day}
          onClick={(event) => {
            try {
              event.currentTarget.showPicker();
            } catch {
              // Without it the browser opens the calendar in its own way
            }
          }}
          onChange={({ target: { value } }) => {
            const isTaken = isDay(value) && value <= today;
            setTyped(isTaken ? null : value);
            if (isTaken) onDay(value);
          }}
          onBlur={() => setTyped(null)}
        />
      </span>
      <button
        type="button"
        aria-label="Next day"
        disabled={day >= today}
        onClick={() => onDay(addDays(day, 1))}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );
}
