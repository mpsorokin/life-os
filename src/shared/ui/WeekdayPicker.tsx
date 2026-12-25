import { WEEKDAY_LABELS } from '@/shared/lib/index.ts';

interface Props {
  label: string;
  days: number[]; // 1 = Monday, 7 = Sunday
  onChange: (days: number[]) => void;
}

export function WeekdayPicker({ label, days, onChange }: Props) {
  const toggle = (day: number) =>
    onChange(
      days.includes(day)
        ? days.filter((other) => other !== day)
        : [...days, day].sort((a, b) => a - b),
    );
  return (
    <div className="weekday-picker" role="group" aria-label={label}>
      {WEEKDAY_LABELS.map((name, i) => (
        <button
          type="button"
          key={name}
          aria-pressed={days.includes(i + 1)}
          onClick={() => toggle(i + 1)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
