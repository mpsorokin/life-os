import { useState } from 'react';
import {
  addDays,
  dayAndMonthShort,
  fullDateShort,
  isDay,
} from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';

interface Props {
  label: string;
  day: string;
  today: string;
  onDay: (day: string) => void;
  // A journal with a form can keep invalid input visible and block saving.
  validation?: {
    wrong: string | null;
    hintId: string;
    onInvalid: (text: string) => void;
  };
}

// The day of the page in one pill: a step back or forward, today by a press on the
// name, any day up to today by the calendar
export function LifestyleDay({ label, day, today, onDay, validation }: Props) {
  // A date that is not finished or is ahead stays in its field until it is left.
  const [typed, setTyped] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const invalid = validation && validation.wrong !== null;
  const name =
    day.slice(0, 4) === today.slice(0, 4)
      ? dayAndMonthShort(day)
      : fullDateShort(day);
  return (
    <div className="segment lifestyle-day">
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
      <span className="lifestyle-date">
        <Icon name="calendar" />
        <input
          type="date"
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? validation.hintId : undefined}
          data-typing={typing || undefined}
          max={today}
          value={validation?.wrong ?? typed ?? day}
          onKeyDown={(event) => setTyping(event.key !== 'Escape')}
          onClick={(event) => {
            if (typing || invalid) return;
            try {
              event.currentTarget.showPicker();
            } catch {
              // Without it the browser opens the calendar in its own way
            }
          }}
          onChange={({ target: { value } }) => {
            if (isDay(value) && value <= today) {
              setTyped(null);
              onDay(value);
            } else if (validation) validation.onInvalid(value);
            else setTyped(value);
          }}
          onBlur={() => {
            setTyping(false);
            setTyped(null);
          }}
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
