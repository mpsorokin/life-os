interface SelectProps {
  label: string;
  value: number;
  options: number[];
  name: (minutes: number) => string;
  onChange: (minutes: number) => void;
}

export function MinutesSelect(props: SelectProps) {
  const { label, value, options, name, onChange } = props;
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {options.map((minutes) => (
          <option key={minutes} value={minutes}>
            {name(minutes)}
          </option>
        ))}
      </select>
    </label>
  );
}

interface TimeProps {
  label: string;
  value: string;
  onChange: (time: string) => void;
}

export function TimeField({ label, value, onChange }: TimeProps) {
  return (
    <label>
      {label}
      <input
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
