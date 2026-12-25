interface Props<T extends string> {
  label: string;
  options: readonly (readonly [value: T, name: string, color: string])[];
  value: string;
  onChange: (value: T) => void;
}

// A row of colours to pick from
export function Swatches<T extends string>(props: Props<T>) {
  return (
    <div className="accents" role="group" aria-label={props.label}>
      {props.options.map(([value, name, color]) => (
        <button
          type="button"
          key={value}
          title={name}
          aria-label={name}
          aria-pressed={value === props.value}
          onClick={() => props.onChange(value)}
        >
          <i style={{ background: color }} />
        </button>
      ))}
    </div>
  );
}
