interface Props {
  minutes: number | undefined;
  onChange: (minutes: number | undefined) => void;
}

export default function MinutesField({ minutes, onChange }: Props) {
  return (
    <label className="workout-minutes">
      How long it took, min
      <input
        className="field"
        inputMode="numeric"
        placeholder="Not measured"
        value={minutes ?? ''}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '').slice(0, 3);
          onChange(Number(digits) || undefined);
        }}
      />
    </label>
  );
}
