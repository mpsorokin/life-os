import { useState } from 'react';
import { lengthLabel } from '@/entities/planner/index.ts';

interface Props {
  label: string;
  value: number;
  min?: number;
  onChange: (minutes: number) => void;
}

const MOST = 24 * 60;

// Whole minutes, with their hours next to the name. Nothing changes while the field
// is empty or wrong.
export function MinutesField({ label, value, min = 5, onChange }: Props) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label>
      <span>
        {label}
        {value >= 60 && <b> {lengthLabel(value)}</b>}
      </span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={MOST}
        step={5}
        value={typed ?? value}
        onChange={(event) => {
          const text = event.target.value;
          const minutes = Number(text);
          setTyped(text);
          if (
            text !== '' &&
            Number.isInteger(minutes) &&
            minutes >= min &&
            minutes <= MOST
          )
            onChange(minutes);
        }}
        onBlur={() => setTyped(null)}
      />
    </label>
  );
}
