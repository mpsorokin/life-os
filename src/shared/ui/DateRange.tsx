import { useState } from 'react';
import { EARLIEST, isDay, type Range } from '@/shared/lib/index.ts';

interface DayProps {
  label: string;
  value: string;
  min: string;
  max: string;
  onChange: (day: string) => void;
}

// A year typed by hand goes through 0002, 0020 and 0202. Such a day stays in the field
// and changes nothing, or a report would be counted from the year 2.
function DayField({ label, value, min, max, onChange }: DayProps) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="date"
      aria-label={label}
      min={min}
      max={max}
      value={typed ?? value}
      onChange={({ target }) => {
        const day = target.value;
        const isRight = isDay(day) && day >= min && day <= max;
        setTyped(isRight ? null : day);
        if (isRight) onChange(day);
      }}
      onBlur={() => setTyped(null)}
    />
  );
}

interface Props {
  range: Range;
  max: string; // the last day to choose
  onChange: (range: Range) => void;
}

// The first and the last day of a period, each with the calendar of the browser
export function DateRange({ range, max, onChange }: Props) {
  const { from, to } = range;
  return (
    <>
      <DayField
        label="From"
        min={EARLIEST}
        max={to}
        value={from}
        onChange={(day) => onChange({ from: day, to })}
      />
      <DayField
        label="To"
        min={from}
        max={max}
        value={to}
        onChange={(day) => onChange({ from, to: day })}
      />
    </>
  );
}
