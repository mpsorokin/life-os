interface Props {
  value: string | undefined; // HH:MM
  onChange: (time: string | undefined) => void;
}

// When it was eaten. It may stay empty: an entry counts for its day either way.
export default function TimeField({ value, onChange }: Props) {
  return (
    <label>
      Time, if you know it
      <input
        type="time"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
    </label>
  );
}
